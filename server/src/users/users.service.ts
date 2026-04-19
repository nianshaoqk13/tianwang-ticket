import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async list(query: any) {
    const { page = 1, pageSize = 20, keyword, role } = query;
    const where: any = {};
    if (role) where.role = role;
    if (keyword) {
      where.OR = [
        { realName: { contains: keyword, mode: 'insensitive' } },
        { username: { contains: keyword, mode: 'insensitive' } },
        { phone: { contains: keyword, mode: 'insensitive' } },
      ];
    }
    const skip = (Number(page) - 1) * Number(pageSize);
    const [list, total] = await Promise.all([
      this.prisma.user.findMany({
        where, skip, take: Number(pageSize), orderBy: { createdAt: 'desc' },
        select: {
          id: true, username: true, realName: true, role: true, phone: true,
          department: true, avatar: true, isActive: true, createdAt: true,
          _count: { select: { assignedTickets: true, createdTickets: true } },
        },
      }),
      this.prisma.user.count({ where }),
    ]);
    return { list, total, page: Number(page), pageSize: Number(pageSize) };
  }

  async detail(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true, username: true, realName: true, role: true, phone: true,
        department: true, avatar: true, isActive: true, createdAt: true,
        _count: { select: { assignedTickets: true, createdTickets: true } },
      },
    });
  }

  async create(data: any) {
    const exists = await this.prisma.user.findUnique({ where: { username: data.username } });
    if (exists) throw new Error('用户名已存在');
    const hashed = await bcrypt.hash(data.password, 10);
    return this.prisma.user.create({
      data: {
        username: data.username,
        password: hashed,
        realName: data.realName,
        phone: data.phone || null,
        role: data.role || 'TECHNICIAN',
        department: data.department || null,
      },
    });
  }

  async update(id: string, data: any) {
    const update: any = { realName: data.realName, phone: data.phone, role: data.role, department: data.department, isActive: data.isActive };
    if (data.password) update.password = await bcrypt.hash(data.password, 10);
    return this.prisma.user.update({ where: { id }, data: update });
  }

  async delete(id: string) {
    return this.prisma.user.update({ where: { id }, data: { isActive: false } });
  }

  async technicians() {
    return this.prisma.user.findMany({
      where: { role: 'TECHNICIAN', isActive: true },
      select: { id: true, realName: true, phone: true, avatar: true, department: true },
      orderBy: { realName: 'asc' },
    });
  }
}
