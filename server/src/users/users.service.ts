import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findAll(query: { page?: number; pageSize?: number; role?: string; keyword?: string }) {
    const page = query.page || 1;
    const pageSize = query.pageSize || 20;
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
          department: true, avatar: true, isActive: true, createdAt: true,
          _count: { select: { assignedTickets: true } },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    // Get active ticket counts for each user
    const usersWithStats = await Promise.all(
      list.map(async (u) => {
        const activeTickets = await this.prisma.ticket.count({
          where: { assigneeId: u.id, status: { in: ['IN_PROGRESS', 'ASSIGNED', 'PENDING_REVIEW'] } },
        });
        return { ...u, activeTickets, totalAssigned: u._count.assignedTickets };
      }),
    );

    return { list: usersWithStats, total, page, pageSize };
  }

  async findOne(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true, username: true, realName: true, role: true, phone: true,
        department: true, avatar: true, isActive: true, createdAt: true,
      },
    });
  }

  async create(data: { username: string; password: string; realName: string; role: string; phone?: string; department?: string }) {
    const exists = await this.prisma.user.findUnique({ where: { username: data.username } });
    if (exists) throw new Error('用户名已存在');

    const hashed = await bcrypt.hash(data.password, 10);
    return this.prisma.user.create({
      data: { ...data, password: hashed },
      select: { id: true, username: true, realName: true, role: true },
    });
  }

  async update(id: string, data: { realName?: string; role?: string; phone?: string; department?: string; isActive?: boolean }) {
    return this.prisma.user.update({
      where: { id },
      data,
      select: { id: true, username: true, realName: true, role: true },
    });
  }

  async resetPassword(id: string, newPassword: string) {
    const hashed = await bcrypt.hash(newPassword, 10);
    await this.prisma.user.update({ where: { id }, data: { password: hashed } });
    return { message: '密码重置成功' };
  }

  async remove(id: string) {
    // Soft delete - set isActive to false
    return this.prisma.user.update({
      where: { id },
      data: { isActive: false },
      select: { id: true, username: true, realName: true },
    });
  }
}
