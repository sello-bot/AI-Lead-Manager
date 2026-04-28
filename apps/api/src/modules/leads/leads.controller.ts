
// apps/api/src/modules/leads/leads.controller.ts

import { Response, NextFunction } from 'express';
import { LeadsService } from './leads.service';
import { AuthRequest } from '../../middleware/auth';
import { createLeadSchema, updateLeadSchema, assignLeadSchema, addCommentSchema } from './leads.validator';

const leadsService = new LeadsService();

export class LeadsController {
  async createLead(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const data = createLeadSchema.parse(req.body);
      const lead = await leadsService.createLead(data, req.user?.id);

      res.status(201).json({
        message: 'Lead created successfully',
        data: lead,
      });
    } catch (error) {
      next(error);
    }
  }

  async getLeads(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const {
        page = 1,
        limit = 20,
        status,
        priority,
        source,
        assignedToId,
        search,
        startDate,
        endDate,
      } = req.query;

      const filters = {
        status: status as string,
        priority: priority as string,
        source: source as string,
        assignedToId: assignedToId as string,
        search: search as string,
        startDate: startDate ? new Date(startDate as string) : undefined,
        endDate: endDate ? new Date(endDate as string) : undefined,
      };

      const result = await leadsService.getLeads(
        filters,
        Number(page),
        Number(limit),
        req.user?.id,
        req.user?.role
      );

      res.json(result);
    } catch (error) {
      next(error);
    }
  }

  async getLeadById(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const lead = await leadsService.getLeadById(id, req.user?.id, req.user?.role);

      res.json({ data: lead });
    } catch (error) {
      next(error);
    }
  }

  async updateLead(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const data = updateLeadSchema.parse(req.body);
      const lead = await leadsService.updateLead(id, data, req.user!.id);

      res.json({
        message: 'Lead updated successfully',
        data: lead,
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteLead(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const result = await leadsService.deleteLead(id, req.user!.id);

      res.json(result);
    } catch (error) {
      next(error);
    }
  }

  async assignLead(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { assignToUserId } = assignLeadSchema.parse(req.body);
      const lead = await leadsService.assignLead(id, assignToUserId, req.user!.id);

      res.json({
        message: 'Lead assigned successfully',
        data: lead,
      });
    } catch (error) {
      next(error);
    }
  }

  async addComment(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { content, isInternal } = addCommentSchema.parse(req.body);
      const comment = await leadsService.addComment(id, req.user!.id, content, isInternal);

      res.status(201).json({
        message: 'Comment added successfully',
        data: comment,
      });
    } catch (error) {
      next(error);
    }
  }

  async getLeadStats(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const stats = await leadsService.getLeadStats(req.user?.id, req.user?.role);

      res.json({ data: stats });
    } catch (error) {
      next(error);
    }
  }
}