import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';

@Injectable()
export class DeviceCategoriesService {
  constructor(private prisma: PrismaService) {}

  // 获取树形分类列表
  async tree() {
    const all = await this.prisma.deviceCategory.findMany({
      where: { isActive: true },
      orderBy: [{ sort: 'asc' }, { createdAt: 'asc' }],
      include: { _count: { select: { devices: true } } },
    });

    // 组装树形结构
    const roots = all.filter(c => !c.parentId);
    const buildTree = (parent: any): any => ({
      ...parent,
      children: all
        .filter(c => c.parentId === parent.id)
        .map(child => buildTree(child)),
    });

    return roots.map(r => buildTree(r));
  }

  // 获取所有平铺列表（用于下拉选择）
  async list() {
    return this.prisma.deviceCategory.findMany({
      where: { isActive: true },
      orderBy: [{ level: 'asc' }, { sort: 'asc' }],
      select: { id: true, name: true, code: true, parentId: true, level: true, sort: true, remark: true },
    });
  }

  async detail(id: string) {
    return this.prisma.deviceCategory.findUnique({
      where: { id },
      include: {
        children: { where: { isActive: true }, orderBy: { sort: 'asc' } },
        parent: true,
        _count: { select: { devices: true } },
      },
    });
  }

  async create(data: { name: string; code?: string; parentId?: string; level?: number; sort?: number; remark?: string }) {
    // 如果有 parentId，自动判断 level
    let level = data.level || 1;
    if (data.parentId) {
      const parent = await this.prisma.deviceCategory.findUnique({ where: { id: data.parentId } });
      level = parent ? parent.level + 1 : 1;
    }

    return this.prisma.deviceCategory.create({
      data: { name: data.name, code: data.code, parentId: data.parentId, level, sort: data.sort || 0, remark: data.remark },
    });
  }

  async update(id: string, data: { name?: string; code?: string; sort?: number; remark?: string; isActive?: boolean }) {
    return this.prisma.deviceCategory.update({ where: { id }, data });
  }

  async delete(id: string) {
    // 检查是否有子分类
    const children = await this.prisma.deviceCategory.count({ where: { parentId: id, isActive: true } });
    if (children > 0) throw new Error('该分类下有子分类，请先删除子分类');

    // 检查是否有关联设备
    const deviceCount = await this.prisma.device.count({ where: { categoryId: id } });
    if (deviceCount > 0) throw new Error(`该分类下有 ${deviceCount} 台设备，请先转移或删除设备`);

    return this.prisma.deviceCategory.delete({ where: { id } });
  }

  // 获取区域列表（一级分类）
  async regions() {
    return this.prisma.deviceCategory.findMany({
      where: { level: 1, isActive: true },
      orderBy: { sort: 'asc' },
      include: { children: { where: { isActive: true }, orderBy: { sort: 'asc' } } },
    });
  }

  // 获取某个区域下的项目（二级分类）
  async projects(regionId: string) {
    return this.prisma.deviceCategory.findMany({
      where: { parentId: regionId, isActive: true },
      orderBy: { sort: 'asc' },
    });
  }
}
