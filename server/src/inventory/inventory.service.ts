import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';

@Injectable()
export class InventoryService {
  private readonly logger = new Logger(InventoryService.name);

  constructor(private prisma: PrismaService) {}

  // ========== 物料管理 ==========
  async listItems(query: any) {
    const { page = 1, pageSize = 20, keyword, category } = query;
    const where: any = { isActive: true };
    if (category) where.category = category;
    if (keyword) {
      where.OR = [
        { name: { contains: keyword, mode: 'insensitive' } },
        { code: { contains: keyword, mode: 'insensitive' } },
        { specification: { contains: keyword, mode: 'insensitive' } },
      ];
    }
    const skip = (Number(page) - 1) * Number(pageSize);
    const [list, total] = await Promise.all([
      this.prisma.inventoryItem.findMany({ where, skip, take: Number(pageSize), orderBy: { createdAt: 'desc' } }),
      this.prisma.inventoryItem.count({ where }),
    ]);
    return { list, total, page: Number(page), pageSize: Number(pageSize) };
  }

  async getItem(id: string) {
    return this.prisma.inventoryItem.findUnique({ where: { id } });
  }

  async createItem(data: any) {
    return this.prisma.inventoryItem.create({
      data: { code: data.code, name: data.name, category: data.category, specification: data.specification, unit: data.unit || '个', stockQty: data.stockQty || 0, minQty: data.minQty || 5, price: data.price, location: data.location, remark: data.remark },
    });
  }

  async updateItem(id: string, data: any) {
    const fields = ['name', 'category', 'specification', 'unit', 'minQty', 'price', 'location', 'remark', 'isActive'];
    const update: any = {};
    fields.forEach(f => { if (data[f] !== undefined) update[f] = data[f]; });
    return this.prisma.inventoryItem.update({ where: { id }, data: update });
  }

  async deleteItem(id: string) {
    // Soft delete
    return this.prisma.inventoryItem.update({ where: { id }, data: { isActive: false } });
  }

  // ========== 库存预警 ==========
  async alerts() {
    const items = await this.prisma.inventoryItem.findMany({
      where: { isActive: true },
      orderBy: { stockQty: 'asc' },
    });
    return items.filter(i => i.stockQty <= i.minQty);
  }

  // ========== 库存操作 ==========
  async inbound(itemId: string, quantity: number, operatorId: string, remark?: string) {
    const item = await this.prisma.inventoryItem.findUnique({ where: { id: itemId } });
    if (!item) throw new Error('物料不存在');

    const afterQty = item.stockQty + quantity;
    await this.prisma.inventoryItem.update({ where: { id: itemId }, data: { stockQty: afterQty } });

    return this.prisma.inventoryTransaction.create({
      data: { itemId, type: 'INBOUND', quantity, beforeQty: item.stockQty, afterQty, operatorId, remark: remark || '入库' },
    });
  }

  async outbound(itemId: string, quantity: number, operatorId: string, technicianId: string, ticketId?: string, remark?: string) {
    const item = await this.prisma.inventoryItem.findUnique({ where: { id: itemId } });
    if (!item) throw new Error('物料不存在');
    if (item.stockQty < quantity) throw new Error(`库存不足：当前 ${item.stockQty}，需要 ${quantity}`);

    const afterQty = item.stockQty - quantity;
    await this.prisma.inventoryItem.update({ where: { id: itemId }, data: { stockQty: afterQty } });

    return this.prisma.inventoryTransaction.create({
      data: { itemId, type: 'OUTBOUND', quantity, beforeQty: item.stockQty, afterQty, operatorId, technicianId, ticketId, remark: remark || '领用出库' },
    });
  }

  async returnItem(itemId: string, quantity: number, operatorId: string, technicianId: string, ticketId?: string, remark?: string) {
    const item = await this.prisma.inventoryItem.findUnique({ where: { id: itemId } });
    if (!item) throw new Error('物料不存在');

    const afterQty = item.stockQty + quantity;
    await this.prisma.inventoryItem.update({ where: { id: itemId }, data: { stockQty: afterQty } });

    return this.prisma.inventoryTransaction.create({
      data: { itemId, type: 'RETURN', quantity, beforeQty: item.stockQty, afterQty, operatorId, technicianId, ticketId, remark: remark || '退还入库' },
    });
  }

  async useItem(itemId: string, quantity: number, operatorId: string, technicianId: string, ticketId?: string, remark?: string) {
    // 确认使用（消耗），记录但不改变库存（出库时已扣减）
    return this.prisma.inventoryTransaction.create({
      data: { itemId, type: 'USE', quantity, beforeQty: 0, afterQty: 0, operatorId, technicianId, ticketId, remark: remark || '确认使用' },
    });
  }

  // ========== 小程序：技术员领用/退还 ==========
  async technicianOutbound(data: any, technicianId: string) {
    // data: { items: [{itemId, quantity}], ticketId?, remark? }
    const results = [];
    for (const item of data.items) {
      const result = await this.outbound(item.itemId, item.quantity, technicianId, technicianId, data.ticketId, data.remark || '技术员领用');
      results.push(result);
    }
    return results;
  }

  async technicianReturn(data: any, technicianId: string) {
    // data: { items: [{itemId, quantity}], ticketId?, remark? }
    const results = [];
    for (const item of data.items) {
      const result = await this.returnItem(item.itemId, item.quantity, technicianId, technicianId, data.ticketId, data.remark || '技术员退还');
      results.push(result);
    }
    return results;
  }

  // ========== 查询记录 ==========
  async transactions(query: any) {
    const { page = 1, pageSize = 20, itemId, technicianId, type, startDate, endDate } = query;
    const where: any = {};
    if (itemId) where.itemId = itemId;
    if (technicianId) where.technicianId = technicianId;
    if (type) where.type = type;
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }
    const skip = (Number(page) - 1) * Number(pageSize);
    const [list, total] = await Promise.all([
      this.prisma.inventoryTransaction.findMany({
        where, skip, take: Number(pageSize), orderBy: { createdAt: 'desc' },
        include: {
          item: { select: { id: true, code: true, name: true, unit: true } },
          operator: { select: { id: true, realName: true } },
          technician: { select: { id: true, realName: true } },
          ticket: { select: { id: true, ticketNo: true, title: true } },
        },
      }),
      this.prisma.inventoryTransaction.count({ where }),
    ]);
    return { list, total, page: Number(page), pageSize: Number(pageSize) };
  }

  // ========== 统计 ==========
  async stats() {
    const [totalItems, totalStock, lowStockItems, recentTx] = await Promise.all([
      this.prisma.inventoryItem.count({ where: { isActive: true } }),
      this.prisma.inventoryItem.aggregate({ where: { isActive: true }, _sum: { stockQty: true } }),
      this.prisma.inventoryItem.findMany({ where: { isActive: true } }),
      this.prisma.inventoryTransaction.count({ where: { createdAt: { gte: new Date(Date.now() - 7 * 86400000) } } }),
    ]);
    const lowStock = lowStockItems.filter(i => i.stockQty <= i.minQty).length;
    return { totalItems, totalStock: totalStock._sum.stockQty || 0, lowStock, weekTransactions: recentTx };
  }

  // ========== 分类列表 ==========
  async categories() {
    const items = await this.prisma.inventoryItem.findMany({
      where: { isActive: true },
      select: { category: true },
      distinct: ['category'],
    });
    return items.map(i => i.category).filter(Boolean);
  }
}
