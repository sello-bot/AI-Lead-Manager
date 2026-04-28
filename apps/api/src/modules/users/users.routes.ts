import { Router } from 'express';
import { UsersController } from './users.controller';
import { authenticate, authorize } from '../../middleware/auth';

const router = Router();
const usersController = new UsersController();

// All routes require authentication and ADMIN or SALES_MANAGER role
router.use(authenticate);
router.use(authorize('ADMIN', 'SALES_MANAGER'));

router.get('/', usersController.getAllUsers.bind(usersController));
router.get('/:id', usersController.getUserById.bind(usersController));
router.post('/', usersController.createUser.bind(usersController));
router.patch('/:id', usersController.updateUser.bind(usersController));
router.delete('/:id', authorize('ADMIN'), usersController.deleteUser.bind(usersController));
router.patch('/:id/toggle-status', usersController.toggleUserStatus.bind(usersController));
router.get('/:id/stats', usersController.getUserStats.bind(usersController));

export default router;