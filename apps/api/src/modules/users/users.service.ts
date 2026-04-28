import { prisma } from '../../config/database';
import { AppError } from '../../middleware/error-handler';
import { hashPassword } from '../../utils/crypto';
import { logger } from '../../utils/logger';

interface CreateUserData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: 'ADMIN' | 'SALES_MANAGER' | 'SALES_REP' | 'VIEWER';
}

interface UpdateUserData {
  firstName?: string;
  lastName?: string;
  role?: string;
  isActive?: boolean;
}

export class UsersService {
  async getAllUsers(page = 1, limit = 20) {
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          isActive: true,
          lastLoginAt: true,
          createdAt: true,
          _count: {
            select: {
              assignedLeads: true,
            },
          },
        },
      }),
      prisma.user.count(),
    ]);

    return {
      data: users,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getUserById(id: string) {
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            assignedLeads: true,
            activities: true,
            comments: true,
          },
        },
      },
    });

    if (!user) {
      throw new AppError(404, 'User not found');
    }

    return user;
  }

  async createUser(data: CreateUserData, createdBy: string) {
    const existingUser = await prisma.user.findUnique({
      where: { email: data.email.toLowerCase() },
    });

    if (existingUser) {
      throw new AppError(409, 'User with this email already exists');
    }

    const passwordHash = await hashPassword(data.password);

    const user = await prisma.user.create({
      data: {
        email: data.email.toLowerCase(),
        passwordHash,
        firstName: data.firstName,
        lastName: data.lastName,
        role: data.role,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: createdBy,
        action: 'user_created',
        entityType: 'user',
        entityId: user.id,
        changes: { email: user.email, role: user.role },
      },
    });

    logger.info(`User created: ${user.email} by ${createdBy}`);

    return user;
  }

  async updateUser(id: string, data: UpdateUserData, updatedBy: string) {
    const existingUser = await prisma.user.findUnique({
      where: { id },
    });

    if (!existingUser) {
      throw new AppError(404, 'User not found');
    }

    const user = await prisma.user.update({
      where: { id },
      data,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        updatedAt: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: updatedBy,
        action: 'user_updated',
        entityType: 'user',
        entityId: id,
        changes: data,
      },
    });

    logger.info(`User updated: ${id} by ${updatedBy}`);

    return user;
  }

  async deleteUser(id: string, deletedBy: string) {
    const user = await prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new AppError(404, 'User not found');
    }

    // Unassign all leads before deletion
    await prisma.lead.updateMany({
      where: { assignedToId: id },
      data: { assignedToId: null },
    });

    await prisma.user.delete({
      where: { id },
    });

    await prisma.auditLog.create({
      data: {
        userId: deletedBy,
        action: 'user_deleted',
        entityType: 'user',
        entityId: id,
        changes: { email: user.email },
      },
    });

    logger.info(`User deleted: ${id} by ${deletedBy}`);

    return { message: 'User deleted successfully' };
  }

  async toggleUserStatus(id: string, updatedBy: string) {
    const user = await prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new AppError(404, 'User not found');
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: { isActive: !user.isActive },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        isActive: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: updatedBy,
        action: user.isActive ? 'user_deactivated' : 'user_activated',
        entityType: 'user',
        entityId: id,
      },
    });

    logger.info(`User ${user.isActive ? 'deactivated' : 'activated'}: ${id}`);

    return updatedUser;
  }

  async getUserStats(userId: string) {
    const stats = await prisma.lead.groupBy({
      by: ['status'],
      where: { assignedToId: userId },
      _count: true,
    });

    const total = await prisma.lead.count({
      where: { assignedToId: userId },
    });

    return {
      total,
      byStatus: stats,
    };
  }
}