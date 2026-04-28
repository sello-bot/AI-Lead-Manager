
// apps/api/src/workers/notification.worker.ts

import { Worker, Job } from 'bullmq';
import { redis } from '../config/redis';
import { prisma } from '../config/database';
import { logger } from '../utils/logger';
import nodemailer from 'nodemailer';
import axios from 'axios';

interface EmailNotification {
  to: string;
  subject: string;
  html: string;
  leadId?: string;
}

interface SlackNotification {
  channel: string;
  message: string;
  leadId?: string;
}

interface HighValueLeadNotification {
  leadId: string;
  score: number;
  summary: string;
}

// Email transporter
const emailTransporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export const notificationWorker = new Worker(
  'notifications',
  async (job: Job) => {
    logger.info(`Processing notification: ${job.name}`);

    try {
      switch (job.name) {
        case 'send-email':
          await sendEmail(job.data as EmailNotification);
          break;

        case 'send-slack':
          await sendSlack(job.data as SlackNotification);
          break;

        case 'high-value-lead':
          await notifyHighValueLead(job.data as HighValueLeadNotification);
          break;

        default:
          logger.warn(`Unknown notification type: ${job.name}`);
      }

      return { success: true };
    } catch (error) {
      logger.error(`Notification failed: ${job.name}`, error);
      throw error;
    }
  },
  {
    connection: redis,
    concurrency: 3,
  }
);

async function sendEmail(data: EmailNotification) {
  await emailTransporter.sendMail({
    from: `${process.env.SMTP_FROM_NAME} <${process.env.SMTP_FROM_EMAIL}>`,
    to: data.to,
    subject: data.subject,
    html: data.html,
  });

  // Log to database
  await prisma.notification.create({
    data: {
      type: 'EMAIL',
      recipient: data.to,
      subject: data.subject,
      content: data.html,
      leadId: data.leadId,
      sent: true,
      sentAt: new Date(),
    },
  });

  logger.info(`Email sent to ${data.to}`);
}

async function sendSlack(data: SlackNotification) {
  if (!process.env.SLACK_WEBHOOK_URL) {
    logger.warn('Slack webhook URL not configured');
    return;
  }

  await axios.post(process.env.SLACK_WEBHOOK_URL, {
    channel: data.channel,
    text: data.message,
  });

  // Log to database
  await prisma.notification.create({
    data: {
      type: 'SLACK',
      recipient: data.channel,
      content: data.message,
      leadId: data.leadId,
      sent: true,
      sentAt: new Date(),
    },
  });

  logger.info(`Slack message sent to ${data.channel}`);
}

async function notifyHighValueLead(data: HighValueLeadNotification) {
  const lead = await prisma.lead.findUnique({
    where: { id: data.leadId },
    include: {
      assignedTo: true,
    },
  });

  if (!lead) return;

  // Send email to assigned user or sales manager
  if (lead.assignedTo) {
    await sendEmail({
      to: lead.assignedTo.email,
      subject: `🔥 High-Value Lead: ${lead.firstName} ${lead.lastName}`,
      html: `
        <h2>High-Value Lead Alert</h2>
        <p>A new high-value lead has been received:</p>
        <ul>
          <li><strong>Name:</strong> ${lead.firstName} ${lead.lastName}</li>
          <li><strong>Company:</strong> ${lead.company || 'N/A'}</li>
          <li><strong>Email:</strong> ${lead.email}</li>
          <li><strong>AI Score:</strong> ${data.score}/100</li>
        </ul>
        <p><strong>Summary:</strong> ${data.summary}</p>
        <p><a href="${process.env.FRONTEND_URL}/leads/${lead.id}">View Lead Details</a></p>
      `,
      leadId: lead.id,
    });
  }

  // Send Slack notification
  if (process.env.ENABLE_SLACK_NOTIFICATIONS === 'true') {
    await sendSlack({
      channel: process.env.SLACK_CHANNEL || '#leads',
      message: `🔥 *High-Value Lead Alert*\n*Name:* ${lead.firstName} ${lead.lastName}\n*Company:* ${lead.company || 'N/A'}\n*Score:* ${data.score}/100\n*Summary:* ${data.summary}`,
      leadId: lead.id,
    });
  }
}
