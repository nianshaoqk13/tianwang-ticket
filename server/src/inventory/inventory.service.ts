import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';

@Injectable()
export class InventoryService {
  private readonly logger = new Logger(InventoryService.name);
  constructor(private prisma: PrismaService) {}

  // ========== 物料 CRUD ==========
  async listItems(query: any) {
    const { page = 1, pageSize = 20, keyword, category, lowStock } = query;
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
    let [list, total] = await Promise.all([
      this.prisma.inventoryItem.findMany({ where, skip, take: Number(pageSize), orderBy: { createdAt: 'desc' } }),
      this.prisma.inventoryItem.count({ where }),
    ]);
    if (lowStock === '1') list = list.filter(i => i.stockQty <= i.minQty);
    return { list, total, page: Number(page), pageSize: Number(pageSize) };
  }

  async getItem(id: string) {
    return this.prisma.inventoryItem.findUnique({
      where: { id },
      include: {
        transactions: { take: 5, orderBy: { createdAt: 'desc' }, include: { operator: { select: { realName: true } } } },
        transfers: { take: 5, orderBy: { createdAt: 'desc' }, where: { status: { not: 'CANCELLED' } } },
      },
    });
  }

  async createItem(data: any) {
    const existing = await this.prisma.inventoryItem.findUnique({ where: { code: data.code } });
    if (existing) throw new Error('物料编码已存在');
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
    return this.prisma.inventoryItem.update({ where: { id }, data: { isActive: false } });
  }

  // ========== 库存操作核心 ==========
  private async changeStock(itemId: string, delta: number, type: any, operatorId: string, opts: { technicianId?: string; ticketId?: string; remark?: string; serialNo?: string } = {}) {
    const item = await this.prisma.inventoryItem.findUnique({ where: { id: itemId } });
    if (!item) throw new Error('物料不存在');
    const afterQty = item.stockQty + delta;
    if (afterQty < 0) throw new Error(`库存不足：当前 ${item.stockQty}，需要 ${Math.abs(delta)}`);
    await this.prisma.inventoryItem.update({ where: { id: itemId }, data: { stockQty: afterQty } });
    return this.prisma.inventoryTransaction.create({
      data: { itemId, type, quantity: Math.abs(delta), beforeQty: item.stockQty, afterQty, operatorId, ...opts },
    });
  }

  // 入库
  async inbound(itemId: string, quantity: number, operatorId: string, remark?: string, serialNo?: string) {
    return this.changeStock(itemId, quantity, 'INBOUND', operatorId, { remark: remark || '入库', serialNo });
  }

  // 出库领用
  async outbound(itemId: string, quantity: number, operatorId: string, technicianId: string, ticketId?: string, remark?: string, serialNo?: string) {
    return this.changeStock(itemId, -quantity, 'OUTBOUND', operatorId, { technicianId, ticketId, remark: remark || '领用出库', serialNo });
  }

  // 退还入库
  async returnItem(itemId: string, quantity: number, operatorId: string, technicianId: string, ticketId?: string, remark?: string, serialNo?: string) {
    return this.changeStock(itemId, quantity, 'RETURN', operatorId, { technicianId, ticketId, remark: remark || '退还入库', serialNo });
  }

  // 确认使用（记录消耗，不改库存）
  async useItem(itemId: string, quantity: number, operatorId: string, ticketId?: string, remark?: string) {
    return this.prisma.inventoryTransaction.create({
      data: { itemId, type: 'USE', quantity, beforeQty: 0, afterQty: 0, operatorId, ticketId, remark: remark || '确认使用' },
    });
  }

  // 盘点调整
  async adjustStock(itemId: string, newQty: number, operatorId: string, remark?: string) {
    const item = await this.prisma.inventoryItem.findUnique({ where: { id: itemId } });
    if (!item) throw new Error('物料不存在');
    const delta = newQty - item.stockQty;
    await this.prisma.inventoryItem.update({ where: { id: itemId }, data: { stockQty: newQty } });
    return this.prisma.inventoryTransaction.create({
      data: { itemId, type: 'ADJUST', quantity: Math.abs(delta), beforeQty: item.stockQty, afterQty: newQty, operatorId, remark: remark || `盘点调整: ${item.stockQty} → ${newQty}` },
    });
  }

  // ========== 调拨流程 ==========
  async createTransfer(data: any, requesterId: string) {
    const item = await this.prisma.inventoryItem.findUnique({ where: { id: data.itemId } });
    if (!item) throw new Error('物料不存在');
    if (item.stockQty < data.quantity) throw new Error(`库存不足：当前 ${item.stockQty}`);
    return this.prisma.inventoryTransfer.create({
      data: { itemId: data.itemId, quantity: data.quantity, fromLocation: data.fromLocation || item.location, toLocation: data.toLocation, toUserId: data.toUserId, reason: data.reason, requesterId },
      include: { item: { select: { code: true, name: true, unit: true } }, requester: { select: { realName: true } } },
    });
  }

  async approveTransfer(id: string, approverId: string, approved: boolean, remark?: string) {
    const transfer = await this.prisma.inventoryTransfer.findUnique({ where: { id }, include: { item: true } });
    if (!transfer) throw new Error('调拨单不存在');
    if (transfer.status !== 'PENDING') throw new Error('该调拨单已处理');

    if (!approved) {
      return this.prisma.inventoryTransfer.update({
        where: { id }, data: { status: 'REJECTED', approverId, approvedAt: new Date(), remark },
      });
    }

    // Approved: deduct from source
    await this.changeStock(transfer.itemId, -transfer.quantity, 'TRANSFER_OUT', approverId, { technicianId: transfer.toUserId, remark: `调出至${transfer.toLocation || '未知'}`, serialNo: data?.serialNo });

    return this.prisma.inventoryTransfer.update({
      where: { id },
      data: { status: 'APPROVED', approverId, approvedAt: new Date(), remark },
      include: { item: { select: { code: true, name: true } } },
    });
  }

  async completeTransfer(id: string, operatorId: string) {
    const transfer = await this.prisma.inventoryTransfer.findUnique({ where: { id }, include: { item: true } });
    if (!transfer) throw new Error('调拨单不存在');
    if (transfer.status !== 'APPROVED') throw new Error('调拨单未批准或已完成');

    // Add to destination (could be same item stock or different location)
    await this.changeStock(transfer.itemId, transfer.quantity, 'TRANSFER_IN', operatorId, { remark: `从${transfer.fromLocation || '未知'}调入` });

    return this.prisma.inventoryTransfer.update({
      where: { id },
      data: { status: 'COMPLETED', completedAt: new Date() },
    });
  }

  async cancelTransfer(id: string, userId: string) {
    const transfer = await this.prisma.inventoryTransfer.findUnique({ where: { id } });
    if (!transfer) throw new Error('调拨单不存在');
    if (!['PENDING'].includes(transfer.status)) throw new Error('只有待审核的调拨单可以取消');
    return this.prisma.inventoryTransfer.update({
      where: { id }, data: { status: 'CANCELLED', remark: '申请人取消' },
    });
  }

  async listTransfers(query: any) {
    const { page = 1, pageSize = 20, status, itemId } = query;
    const where: any = {};
    if (status) where.status = status;
    if (itemId) where.itemId = itemId;
    const skip = (Number(page) - 1) * Number(pageSize);
    const [list, total] = await Promise.all([
      this.prisma.inventoryTransfer.findMany({
        where, skip, take: Number(pageSize), orderBy: { createdAt: 'desc' },
        include: {
          item: { select: { id: true, code: true, name: true, unit: true } },
          requester: { select: { id: true, realName: true } },
          approver: { select: { id: true, realName: true } },
          toUser: { select: { id: true, realName: true } },
        },
      }),
      this.prisma.inventoryTransfer.count({ where }),
    ]);
    return { list, total, page: Number(page), pageSize: Number(pageSize) };
  }

  // ========== 小程序技术员领用/退还 ==========
  async technicianOutbound(data: any, technicianId: string) {
    const results = [];
    for (const item of data.items) {
      results.push(await this.outbound(item.itemId, item.quantity, technicianId, technicianId, data.ticketId, data.remark || '技术员领用'));
    }
    return results;
  }

  async technicianReturn(data: any, technicianId: string) {
    const results = [];
    for (const item of data.items) {
      results.push(await this.returnItem(item.itemId, item.quantity, technicianId, technicianId, data.ticketId, data.remark || '技术员退还'));
    }
    return results;
  }

  // ========== 查询 ==========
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

  async alerts() {
    const items = await this.prisma.inventoryItem.findMany({ where: { isActive: true }, orderBy: { stockQty: 'asc' } });
    return items.filter(i => i.stockQty <= i.minQty);
  }

  async stats() {
    const [totalItems, totalStock, lowItems, weekTx, pendingTransfers] = await Promise.all([
      this.prisma.inventoryItem.count({ where: { isActive: true } }),
      this.prisma.inventoryItem.aggregate({ where: { isActive: true }, _sum: { stockQty: true } }),
      this.prisma.inventoryItem.findMany({ where: { isActive: true } }),
      this.prisma.inventoryTransaction.count({ where: { createdAt: { gte: new Date(Date.now() - 7 * 86400000) } } }),
      this.prisma.inventoryTransfer.count({ where: { status: 'PENDING' } }),
    ]);
    return { totalItems, totalStock: totalStock._sum.stockQty || 0, lowStock: lowItems.filter(i => i.stockQty <= i.minQty).length, weekTransactions: weekTx, pendingTransfers };
  }

  async categories() {
    const items = await this.prisma.inventoryItem.findMany({ where: { isActive: true }, select: { category: true }, distinct: ['category'] });
    return items.map(i => i.category).filter(Boolean);
  }
}
