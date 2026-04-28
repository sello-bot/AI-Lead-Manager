// apps/api/src/modules/leads/leads.routes.ts

import { Router } from 'express';
import { LeadsController } from './leads.controller';
import { authenticate, authorize, authenticateApiKey } from '../../middleware/auth';

const router = Router();
const leadsController = new LeadsController();

// Public endpoint for web form submissions (with API key)
router.post('/public', authenticateApiKey, leadsController.createLead.bind(leadsController));

// Protected endpoints
router.use(authenticate);

router.get('/stats', leadsController.getLeadStats.bind(leadsController));
router.get('/', leadsController.getLeads.bind(leadsController));
router.post('/', authorize('ADMIN', 'SALES_MANAGER', 'SALES_REP'), leadsController.createLead.bind(leadsController));
router.get('/:id', leadsController.getLeadById.bind(leadsController));
router.patch('/:id', authorize('ADMIN', 'SALES_MANAGER', 'SALES_REP'), leadsController.updateLead.bind(leadsController));
router.delete('/:id', authorize('ADMIN', 'SALES_MANAGER'), leadsController.deleteLead.bind(leadsController));
router.post('/:id/assign', authorize('ADMIN', 'SALES_MANAGER'), leadsController.assignLead.bind(leadsController));
router.post('/:id/comments', leadsController.addComment.bind(leadsController));

export default router;