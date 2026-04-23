import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';

@Injectable()
export class SolutionsService {
  constructor(private prisma: PrismaService) {}

  async list() {
    return this.prisma.solutionTemplate.findMany({
      where: { isActive: true },
      orderBy: [{ category: 'asc' }, { sortOrder: 'asc' }, { name: 'asc' }],
    });
  }

  async listAll() {
    return this.prisma.solutionTemplate.findMany({
      orderBy: [{ category: 'asc' }, { sortOrder: 'asc' }, { name: 'asc' }],
    });
  }

  async create(data: { name: string; category?: string; sortOrder?: number }) {
    return this.prisma.solutionTemplate.create({
      data: { name: data.name, category: data.category || 'other', sortOrder: data.sortOrder || 0 },
    });
  }

  async update(id: string, data: { name?: string; category?: string; sortOrder?: number; isActive?: boolean }) {
    return this.prisma.solutionTemplate.update({ where: { id }, data });
  }

  async delete(id: string) {
    return this.prisma.solutionTemplate.delete({ where: { id } });
  }
}
