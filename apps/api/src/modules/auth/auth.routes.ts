// apps/api/src/modules/auth/auth.routes.ts

import { Router } from 'express';
import { AuthController } from './auth.controller';
import { authenticate } from '../../middleware/auth';
import { strictRateLimiter } from '../../middleware/rate-limiter';

const router = Router();
const authController = new AuthController();

// Public routes (with strict rate limiting)
router.post('/register', strictRateLimiter, authController.register.bind(authController));
router.post('/login', strictRateLimiter, authController.login.bind(authController));
router.post('/refresh', strictRateLimiter, authController.refreshToken.bind(authController));

// Protected routes
router.get('/me', authenticate, authController.getCurrentUser.bind(authController));
router.post('/logout', authenticate, authController.logout.bind(authController));

export default router;