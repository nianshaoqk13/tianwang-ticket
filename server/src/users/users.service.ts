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
          department: true, avatar: true, isActive: true, createdAt: true,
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
        department: true, avatar: true, isActive: true, createdAt: true,
      },
    });
  }

  async create(data: { username: string; password: string; realName: string; role?: string; phone?: string; department?: string }) {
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
      },
      select: { id: true, username: true, realName: true, role: true },
    });
  }

  async update(id: string, data: { realName?: string; role?: string; phone?: string; department?: string; isActive?: boolean }) {
    const updateData: any = {};
    if (data.realName !== undefined) updateData.realName = data.realName;
    if (data.role !== undefined) updateData.role = data.role;
    if (data.phone !== undefined) updateData.phone = data.phone;
    if (data.department !== undefined) updateData.department = data.department;
    if (data.isActive !== undefined) updateData.isActive = data.isActive;
    return this.prisma.user.update({
      where: { id },
      data: updateData,
      select: { id: true, username: true, realName: true, role: true },
    });
  }

  async delete(id: string) {
    // Soft delete - set isActive to false
    return this.prisma.user.update({
      where: { id },
      data: { isActive: false },
      select: { id: true, username: true, realName: true },
    });
  }
}
