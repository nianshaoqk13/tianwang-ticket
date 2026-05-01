import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async list(query: { page?: number; pageSize?: number; role?: string; keyword?: string }) {
    const page = Number(query.page) || 1;
    const pageSize = Number(query.pageSize) || 20;
    const where: any = {};
    if (query.role) where.role = query.role;
    if (query.keyword) {
      where.OR = [
        { username: { contains: query.keyword, mode: 'insensitive' } },
        { realName: { contains: query.keyword, mode: 'insensitive' } },
        { phone: { contains: query.keyword, mode: 'insensitive' } },
      ];
    }

    const [list, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true, username: true, realName: true, role: true, phone: true,
          department: true, avatar: true, isActive: true, permissionGroup: true, managedCategoryIds: true, canConfirmLink: true, createdAt: true,
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return { list, total, page, pageSize };
  }

  async technicians() {
    return this.prisma.user.findMany({
      where: { role: 'TECHNICIAN', isActive: true },
      select: { id: true, realName: true, username: true },
      orderBy: { realName: 'asc' },
    });
  }

  async detail(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true, username: true, realName: true, role: true, phone: true,
        department: true, avatar: true, isActive: true, permissionGroup: true, managedCategoryIds: true, canConfirmLink: true, createdAt: true,
      },
    });
  }

  async create(data: { username: string; password: string; realName: string; role?: string; phone?: string; department?: string; permissionGroup?: string; managedCategoryIds?: string; canConfirmLink?: boolean }) {
    const exists = await this.prisma.user.findUnique({ where: { username: data.username } });
    if (exists) throw new Error('用户名已存在');

    const hashed = await bcrypt.hash(data.password, 10);
    return this.prisma.user.create({
      data: {
        username: data.username,
        password: hashed,
        realName: data.realName,
        role: (data.role as any) || 'TECHNICIAN',
        phone: data.phone || null,
        department: data.department || null,
        permissionGroup: data.permissionGroup || null,
        managedCategoryIds: data.managedCategoryIds || null,
      canConfirmLink: data.canConfirmLink || false,
      },
      select: { id: true, username: true, realName: true, role: true },
    });
  }

  async update(id: string, data: { realName?: string; role?: string; phone?: string; department?: string; isActive?: boolean; permissionGroup?: string | null; managedCategoryIds?: string | null; password?: string; canConfirmLink?: boolean }) {
    const updateData: any = {};
    if (data.realName !== undefined) updateData.realName = data.realName;
    if (data.role !== undefined) updateData.role = data.role;
    if (data.phone !== undefined) updateData.phone = data.phone;
    if (data.department !== undefined) updateData.department = data.department;
    if (data.isActive !== undefined) updateData.isActive = data.isActive;
    if (data.permissionGroup !== undefined) updateData.permissionGroup = data.permissionGroup;
    if (data.managedCategoryIds !== undefined) updateData.managedCategoryIds = data.managedCategoryIds;
    if (data.canConfirmLink !== undefined) updateData.canConfirmLink = data.canConfirmLink;
    if (data.password) updateData.password = await bcrypt.hash(data.password, 10);
    return this.prisma.user.update({
      where: { id },
      data: updateData,
      select: { id: true, username: true, realName: true, role: true },
    });
  }

  async delete(id: string) {
    // Hard delete - clean up related records first, then delete user
    await this.prisma.$transaction([
      // 调拨单：解绑申请人
      this.prisma.inventoryTransfer.updateMany({ where: { requesterId: id }, data: { requesterId: null } }),
      // 报销单：解绑创建人
      this.prisma.expenseClaim.updateMany({ where: { creatorId: id }, data: { creatorId: null } }),
      this.prisma.expenseClaim.updateMany({ where: { approverId: id }, data: { approverId: null } }),
      // 工单：解绑创建人和指派人
      this.prisma.ticket.updateMany({ where: { creatorId: id }, data: { creatorId: null } }),
      this.prisma.ticket.updateMany({ where: { assigneeId: id }, data: { assigneeId: null } }),
      // 评论
      this.prisma.ticketComment.deleteMany({ where: { userId: id } }),
      // 操作日志
      this.prisma.operationLog.deleteMany({ where: { userId: id } }),
      // 库存相关
      this.prisma.inventoryTransaction.deleteMany({ where: { operatorId: id } }),
      this.prisma.inventoryTransaction.deleteMany({ where: { technicianId: id } }),
      this.prisma.inventoryTransfer.deleteMany({ where: { toUserId: id } }),
      this.prisma.inventoryTransfer.deleteMany({ where: { requesterId: id } }),
      this.prisma.inventoryTransfer.updateMany({ where: { approverId: id }, data: { approverId: null } }),
      this.prisma.technicianInventory.deleteMany({ where: { userId: id } }),
      // 采购申请
      this.prisma.requisition.deleteMany({ where: { requesterId: id } }),
      this.prisma.requisition.updateMany({ where: { approverId: id }, data: { approverId: null } }),
      // 最后删除用户
      this.prisma.user.delete({ where: { id } }),
    ]);
    return { id };
  }

  async updateLocation(userId: string, latitude: number, longitude: number) {
    if (!latitude || !longitude) return;
    try {
      await this.prisma.user.update({
        where: { id: userId },
        data: { lastLat: latitude, lastLng: longitude, lastLocationAt: new Date() },
      });
    } catch (e) {
      // 用户可能已被删除，静默忽略
    }
  }

  async getLocations(excludeUserId: string) {
    // Return active technicians who reported location in the last 30 minutes
    const cutoff = new Date(Date.now() - 30 * 60 * 1000);
    return this.prisma.user.findMany({
      where: {
        isActive: true,
        role: 'TECHNICIAN',
        lastLat: { not: null },
        lastLng: { not: null },
        lastLocationAt: { gte: cutoff },
        id: { not: excludeUserId },
      },
      select: { id: true, realName: true, lastLat: true, lastLng: true, lastLocationAt: true },
    });
  }

  async getTeams() {
    // Get all permission groups from system_configs
    const config = await this.prisma.systemConfig.findUnique({ where: { key: 'permissionGroups' } });
    const groups: any[] = config ? JSON.parse(config.value) : [];

    // Get all active technicians with their permissionGroup
    const users = await this.prisma.user.findMany({
      where: { isActive: true, role: 'TECHNICIAN' },
      select: { id: true, username: true, realName: true, phone: true, permissionGroup: true, avatar: true },
      orderBy: { realName: 'asc' },
    });

    // Group users by permissionGroup
    const teamMap: Record<string, any[]> = {};
    const ungrouped: any[] = [];

    for (const user of users) {
      if (user.permissionGroup) {
        if (!teamMap[user.permissionGroup]) teamMap[user.permissionGroup] = [];
        teamMap[user.permissionGroup].push(user);
      } else {
        ungrouped.push(user);
      }
    }

    // Collect all groupIds that have members but are not in the config
    const knownIds = new Set(groups.map((g: any) => g.id));
    const orphanIds = Object.keys(teamMap).filter(id => !knownIds.has(id));

    // Auto-create missing groups in the config
    if (orphanIds.length > 0) {
      for (const orphanId of orphanIds) {
        groups.push({
          id: orphanId,
          name: orphanId,
          description: '自动创建',
          permissions: { dashboard: true, tickets: true },
          createdAt: new Date().toISOString(),
        });
      }
      await this.prisma.systemConfig.upsert({
        where: { key: 'permissionGroups' },
        update: { value: JSON.stringify(groups) },
        create: { key: 'permissionGroups', value: JSON.stringify(groups), description: '自定义权限组' },
      });
    }

    // Build teams array (only groups that have members)
    const teams = groups
      .filter((g: any) => teamMap[g.id] && teamMap[g.id].length > 0)
      .map((g: any) => ({
        id: g.id,
        name: g.name,
        description: g.description || '',
        members: teamMap[g.id] || [],
      }));

    // Add ungrouped as a virtual team
    teams.push({
      id: '__ungrouped__',
      name: '未分组',
      description: '未分配到任何分组的技术员',
      members: ungrouped,
    });

    return { teams, totalUsers: users.length };
  }

  async updateTeamAssignments(assignments: { userId: string; groupId: string | null }[]) {
    for (const a of assignments) {
      await this.prisma.user.update({
        where: { id: a.userId },
        data: { permissionGroup: a.groupId || null },
      });
    }
  }

}