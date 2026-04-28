// apps/api/src/modules/leads/leads.service.ts

import { prisma } from '../../config/database';
import { AppError } from '../../middleware/error-handler';
import { logger } from '../../utils/logger';
import { redis } from '../../config/redis';
import { Queue } from 'bullmq';

const enrichmentQueue = new Queue('lead-enrichment', {
  connection: redis,
});

interface CreateLeadData {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  company?: string;
  jobTitle?: string;
  source: string;
  rawData?: any;
  ipAddress?: string;
  userAgent?: string;
  referrer?: string;
}

interface UpdateLeadData {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  company?: string;
  jobTitle?: string;
  status?: string;
  priority?: string;
  assignedToId?: string;
}

interface LeadFilters {
  status?: string;
  priority?: string;
  source?: string;
  assignedToId?: string;
  search?: string;
  startDate?: Date;
  endDate?: Date;
}

export class LeadsService {
  async createLead(data: CreateLeadData, userId?: string) {
    // Check for duplicate
    const existingLead = await prisma.lead.findFirst({
      where: { email: data.email.toLowerCase() },
    });

    if (existingLead) {
      logger.warn(`Duplicate lead attempt: ${data.email}`);
      throw new AppError(409, 'Lead with this email already exists');
    }

    // Create lead
    const lead = await prisma.lead.create({
      data: {
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email.toLowerCase(),
        phone: data.phone,
        company: data.company,
        jobTitle: data.jobTitle,
        source: data.source as any,
        rawData: data.rawData,
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
        referrer: data.referrer,
        status: 'NEW',
        priority: 'MEDIUM',
      },
      include: {
        assignedTo: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });

    // Log activity
    await prisma.activity.create({
      data: {
        leadId: lead.id,
        userId: userId,
        type: 'lead_created',
        description: `Lead created from ${data.source}`,
      },
    });

    // Enqueue for AI enrichment
    await enrichmentQueue.add('enrich-lead', {
      leadId: lead.id,
    });

    logger.info(`Lead created: ${lead.id} - ${lead.email}`);

    return lead;
  }

  async getLeads(filters: LeadFilters, page = 1, limit = 20, userId?: string, userRole?: string) {
    const skip = (page - 1) * limit;

    // Build where clause
    const where: any = {};

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.priority) {
      where.priority = filters.priority;
    }

    if (filters.source) {
      where.source = filters.source;
    }

    if (filters.assignedToId) {
      where.assignedToId = filters.assignedToId;
    }

    // Only sales reps see their own leads
    if (userRole === 'SALES_REP') {
      where.assignedToId = userId;
    }

    if (filters.search) {
      where.OR = [
        { firstName: { contains: filters.search, mode: 'insensitive' } },
        { lastName: { contains: filters.search, mode: 'insensitive' } },
        { email: { contains: filters.search, mode: 'insensitive' } },
        { company: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    if (filters.startDate || filters.endDate) {
      where.createdAt = {};
      if (filters.startDate) {
        where.createdAt.gte = filters.startDate;
      }
      if (filters.endDate) {
        where.createdAt.lte = filters.endDate;
      }
    }

    // Get leads and total count
    const [leads, total] = await Promise.all([
      prisma.lead.findMany({
        where,
        skip,
        take: limit,
        orderBy: [
          { priority: 'desc' },
          { createdAt: 'desc' },
        ],
        include: {
          assignedTo: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          tags: {
            include: {
              tag: true,
            },
          },
          _count: {
            select: {
              activities: true,
              comments: true,
            },
          },
        },
      }),
      prisma.lead.count({ where }),
    ]);

    return {
      data: leads,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getLeadById(id: string, userId?: string, userRole?: string) {
    const lead = await prisma.lead.findUnique({
      where: { id },
      include: {
        assignedTo: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        tags: {
          include: {
            tag: true,
          },
        },
        activities: {
          orderBy: { createdAt: 'desc' },
          take: 50,
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
              },
            },
          },
        },
        comments: {
          orderBy: { createdAt: 'desc' },
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
              },
            },
          },
        },
      },
    });

    if (!lead) {
      throw new AppError(404, 'Lead not found');
    }

    // Sales reps can only see their assigned leads
    if (userRole === 'SALES_REP' && lead.assignedToId !== userId) {
      throw new AppError(403, 'Access denied');
    }

    return lead;
  }

  async updateLead(id: string, data: UpdateLeadData, userId: string) {
    const existingLead = await prisma.lead.findUnique({
      where: { id },
    });

    if (!existingLead) {
      throw new AppError(404, 'Lead not found');
    }

    // Update lead
    const lead = await prisma.lead.update({
      where: { id },
      data,
      include: {
        assignedTo: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });

    // Log activity for status change
    if (data.status && data.status !== existingLead.status) {
      await prisma.activity.create({
        data: {
          leadId: id,
          userId,
          type: 'status_change',
          description: `Status changed from ${existingLead.status} to ${data.status}`,
        },
      });
    }

    // Log activity for assignment
    if (data.assignedToId && data.assignedToId !== existingLead.assignedToId) {
      await prisma.activity.create({
        data: {
          leadId: id,
          userId,
          type: 'assignment',
          description: `Lead assigned to user ${data.assignedToId}`,
        },
      });
    }

    logger.info(`Lead updated: ${id}`);

    return lead;
  }

  async deleteLead(id: string, userId: string) {
    const lead = await prisma.lead.findUnique({
      where: { id },
    });

    if (!lead) {
      throw new AppError(404, 'Lead not found');
    }

    await prisma.lead.delete({
      where: { id },
    });

    logger.info(`Lead deleted: ${id} by user ${userId}`);

    return { message: 'Lead deleted successfully' };
  }

  async assignLead(leadId: string, assignToUserId: string, assignedByUserId: string) {
    const [lead, user] = await Promise.all([
      prisma.lead.findUnique({ where: { id: leadId } }),
      prisma.user.findUnique({ where: { id: assignToUserId } }),
    ]);

    if (!lead) {
      throw new AppError(404, 'Lead not found');
    }

    if (!user) {
      throw new AppError(404, 'User not found');
    }

    const updatedLead = await prisma.lead.update({
      where: { id: leadId },
      data: {
        assignedToId: assignToUserId,
        assignedAt: new Date(),
      },
      include: {
        assignedTo: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });

    await prisma.activity.create({
      data: {
        leadId,
        userId: assignedByUserId,
        type: 'assignment',
        description: `Lead assigned to ${user.firstName} ${user.lastName}`,
      },
    });

    logger.info(`Lead ${leadId} assigned to ${assignToUserId}`);

    return updatedLead;
  }

  async addComment(leadId: string, userId: string, content: string, isInternal = false) {
    const lead = await prisma.lead.findUnique({
      where: { id: leadId },
    });

    if (!lead) {
      throw new AppError(404, 'Lead not found');
    }

    const comment = await prisma.comment.create({
      data: {
        leadId,
        userId,
        content,
        isInternal,
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    await prisma.activity.create({
      data: {
        leadId,
        userId,
        type: 'comment_added',
        description: 'Added a comment',
      },
    });

    return comment;
  }

  async getLeadStats(userId?: string, userRole?: string) {
    const where: any = {};

    if (userRole === 'SALES_REP') {
      where.assignedToId = userId;
    }

    const [total, byStatus, byPriority, bySource] = await Promise.all([
      prisma.lead.count({ where }),
      prisma.lead.groupBy({
        by: ['status'],
        where,
        _count: true,
      }),
      prisma.lead.groupBy({
        by: ['priority'],
        where,
        _count: true,
      }),
      prisma.lead.groupBy({
        by: ['source'],
        where,
        _count: true,
      }),
    ]);

    return {
      total,
      byStatus,
      byPriority,
      bySource,
    };
  }
}