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
          department: true, avatar: true, isActive: true, permissionGroup: true, teamId: true, managedCategoryIds: true, canConfirmLink: true, createdAt: true,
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
        department: true, avatar: true, isActive: true, permissionGroup: true, teamId: true, managedCategoryIds: true, canConfirmLink: true, createdAt: true,
      },
    });
  }

  async create(data: { username: string; password: string; realName: string; role?: string; phone?: string; department?: string; permissionGroup?: string; teamId?: string; managedCategoryIds?: string; canConfirmLink?: boolean }) {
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
        teamId: data.teamId || null,
        managedCategoryIds: data.managedCategoryIds || null,
      canConfirmLink: data.canConfirmLink || false,
      },
      select: { id: true, username: true, realName: true, role: true },
    });
  }

  async update(id: string, data: { realName?: string; role?: string; phone?: string; department?: string; isActive?: boolean; permissionGroup?: string | null; teamId?: string | null; managedCategoryIds?: string | null; password?: string; canConfirmLink?: boolean }) {
    const updateData: any = {};
    if (data.realName !== undefined) updateData.realName = data.realName;
    if (data.role !== undefined) updateData.role = data.role;
    if (data.phone !== undefined) updateData.phone = data.phone;
    if (data.department !== undefined) updateData.department = data.department;
    if (data.isActive !== undefined) updateData.isActive = data.isActive;
    if (data.permissionGroup !== undefined) updateData.permissionGroup = data.permissionGroup;
    if (data.teamId !== undefined) updateData.teamId = data.teamId;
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

  // ========== 员工分组（Team）CRUD ==========

  async getTeams() {
    const teams = await this.prisma.team.findMany({
      include: {
        leader: { select: { id: true, username: true, realName: true, phone: true } },
        members: { select: { id: true, username: true, realName: true, phone: true, permissionGroup: true }, orderBy: { realName: 'asc' } },
      },
      orderBy: { createdAt: 'asc' },
    });

    // 未分组的技术员
    const assignedUserIds = teams.flatMap(t => t.members.map(m => m.id));
    const ungrouped = await this.prisma.user.findMany({
      where: { isActive: true, role: 'TECHNICIAN', teamId: null },
      select: { id: true, username: true, realName: true, phone: true, permissionGroup: true },
      orderBy: { realName: 'asc' },
    });

    return {
      teams: [...teams.map(t => ({
        id: t.id,
        name: t.name,
        leader: t.leader,
        members: t.members,
        createdAt: t.createdAt,
      })), {
        id: '__ungrouped__',
        name: '未分组',
        leader: null,
        members: ungrouped,
      }],
      totalUsers: assignedUserIds.length + ungrouped.length,
    };
  }

  async createTeam(data: { name: string; leaderId: string }) {
    // 验证 leader 是技术员
    const leader = await this.prisma.user.findUnique({ where: { id: data.leaderId } });
    if (!leader || leader.role !== 'TECHNICIAN') throw new Error('组长必须是技术员');
    return this.prisma.team.create({
      data: { name: data.name, leaderId: data.leaderId },
      include: {
        leader: { select: { id: true, username: true, realName: true, phone: true } },
        members: { select: { id: true, username: true, realName: true, phone: true } },
      },
    });
  }

  async updateTeam(id: string, data: { name?: string; leaderId?: string }) {
    if (data.leaderId) {
      const leader = await this.prisma.user.findUnique({ where: { id: data.leaderId } });
      if (!leader || leader.role !== 'TECHNICIAN') throw new Error('组长必须是技术员');
    }
    return this.prisma.team.update({
      where: { id },
      data,
      include: {
        leader: { select: { id: true, username: true, realName: true, phone: true } },
        members: { select: { id: true, username: true, realName: true, phone: true } },
      },
    });
  }

  async deleteTeam(id: string) {
    // 先把组员的 teamId 清空
    await this.prisma.user.updateMany({ where: { teamId: id }, data: { teamId: null } });
    return this.prisma.team.delete({ where: { id } });
  }

  async updateTeamMembers(teamId: string, userIds: string[]) {
    // 先清空这些用户之前的 teamId
    await this.prisma.user.updateMany({ where: { id: { in: userIds } }, data: { teamId: null } });
    // 再设置新的 teamId
    for (const uid of userIds) {
      await this.prisma.user.update({ where: { id: uid }, data: { teamId } });
    }
  }

  async removeTeamMember(userId: string) {
    await this.prisma.user.update({ where: { id: userId }, data: { teamId: null } });
  }

}