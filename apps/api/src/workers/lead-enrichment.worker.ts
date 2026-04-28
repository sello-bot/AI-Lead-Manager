// apps/api/src/workers/lead-enrichment.worker.ts

import { Worker, Job } from 'bullmq';
import { redis } from '../config/redis';
import { prisma } from '../config/database';
import { AIService } from '../modules/ai/ai.service';
import { EnrichmentService } from '../modules/ai/enrichment.service';
import { logger } from '../utils/logger';
import { Queue } from 'bullmq';

const aiService = new AIService();
const enrichmentService = new EnrichmentService();

// Create notification queue
const notificationQueue = new Queue('notifications', {
  connection: redis,
});

interface EnrichLeadJob {
  leadId: string;
}

export const leadEnrichmentWorker = new Worker<EnrichLeadJob>(
  'lead-enrichment',
  async (job: Job<EnrichLeadJob>) => {
    const { leadId } = job.data;

    logger.info(`Processing lead enrichment: ${leadId}`);

    try {
      // Get lead data
      const lead = await prisma.lead.findUnique({
        where: { id: leadId },
      });

      if (!lead) {
        throw new Error('Lead not found');
      }

      // Update progress
      await job.updateProgress(20);

      // Generate AI summary
      const summary = await aiService.generateLeadSummary({
        firstName: lead.firstName,
        lastName: lead.lastName,
        email: lead.email,
        phone: lead.phone || undefined,
        company: lead.company || undefined,
        jobTitle: lead.jobTitle || undefined,
        rawData: lead.rawData,
      });

      await job.updateProgress(40);

      // Score the lead
      const { score, reasoning } = await aiService.scoreLead({
        firstName: lead.firstName,
        lastName: lead.lastName,
        email: lead.email,
        phone: lead.phone || undefined,
        company: lead.company || undefined,
        jobTitle: lead.jobTitle || undefined,
      });

      await job.updateProgress(60);

      // Enrich company data
      let companyData = null;
      if (lead.company) {
        const emailDomain = lead.email.split('@')[1];
        companyData = await enrichmentService.enrichCompanyInfo(
          lead.company,
          emailDomain
        );
      }

      await job.updateProgress(80);

      // Analyze sentiment
      const rawText = JSON.stringify(lead.rawData || {});
      const sentiment = await aiService.analyzeSentiment(rawText);

      // Update lead with enriched data
      await prisma.lead.update({
        where: { id: leadId },
        data: {
          aiScore: score,
          aiSummary: summary,
          enrichedData: companyData,
          sentiment,
          isEnriched: true,
          enrichedAt: new Date(),
        },
      });

      // Log activity
      await prisma.activity.create({
        data: {
          leadId,
          type: 'ai_enrichment',
          description: `Lead enriched with AI score: ${score}`,
          metadata: {
            score,
            reasoning,
            sentiment,
          },
        },
      });

      // Queue notification for high-value leads
      if (score >= 80) {
        await notificationQueue.add('high-value-lead', {
          leadId,
          score,
          summary,
        });
      }

      await job.updateProgress(100);

      logger.info(`Lead enrichment completed: ${leadId} - Score: ${score}`);

      return {
        leadId,
        score,
        summary,
        sentiment,
        companyData,
      };
    } catch (error) {
      logger.error(`Lead enrichment failed: ${leadId}`, error);

      // Update lead with error
      await prisma.lead.update({
        where: { id: leadId },
        data: {
          enrichmentError: error instanceof Error ? error.message : 'Unknown error',
        },
      });

      throw error;
    }
  },
  {
    connection: redis,
    concurrency: parseInt(process.env.WORKER_CONCURRENCY || '5'),
    limiter: {
      max: 10,
      duration: 1000,
    },
  }
);

leadEnrichmentWorker.on('completed', (job) => {
  logger.info(`Job ${job.id} completed`);
});

leadEnrichmentWorker.on('failed', (job, err) => {
  logger.error(`Job ${job?.id} failed:`, err);
});