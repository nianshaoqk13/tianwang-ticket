import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import * as dayjs from 'dayjs';

@Injectable()
export class InventoryService {
  private readonly logger = new Logger(InventoryService.name);
  constructor(private prisma: PrismaService) {}

  private readonly typeMap: Record<string, string> = {
    INBOUND: '入库', OUTBOUND: '领用出库', RETURN: '退还入库', USE: '确认使用', ADJUST: '盘点调整',
    TRANSFER_OUT: '调拨出库', TRANSFER_IN: '调拨入库',
  };
  private readonly reqTypeMap: Record<string, string> = { REQUISITION: '领用', RETURN: '退还' };
  private readonly reqStatusMap: Record<string, string> = { PENDING: '待审批', APPROVED: '已批准', REJECTED: '已拒绝' };
  private readonly transferStatusMap: Record<string, string> = { PENDING: '待审核', APPROVED: '已批准', COMPLETED: '已完成', REJECTED: '已拒绝', CANCELLED: '已取消' };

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
    if (afterQty < 0) throw new Error('库存不足：当前 ' + item.stockQty + '，需要 ' + Math.abs(delta));
    await this.prisma.inventoryItem.update({ where: { id: itemId }, data: { stockQty: afterQty } });
    return this.prisma.inventoryTransaction.create({
      data: { itemId, type, quantity: Math.abs(delta), beforeQty: item.stockQty, afterQty, operatorId, ...opts },
    });
  }

  async inbound(itemId: string, quantity: number, operatorId: string, remark?: string, serialNo?: string) {
    return this.changeStock(itemId, quantity, 'INBOUND', operatorId, { remark: remark || '入库', serialNo });
  }

  async outbound(itemId: string, quantity: number, operatorId: string, technicianId: string, ticketId?: string, remark?: string, serialNo?: string) {
    return this.changeStock(itemId, -quantity, 'OUTBOUND', operatorId, { technicianId, ticketId, remark: remark || '领用出库', serialNo });
  }

  async returnItem(itemId: string, quantity: number, operatorId: string, technicianId: string, ticketId?: string, remark?: string, serialNo?: string) {
    return this.changeStock(itemId, quantity, 'RETURN', operatorId, { technicianId, ticketId, remark: remark || '退还入库', serialNo });
  }

  async useItem(itemId: string, quantity: number, operatorId: string, ticketId?: string, remark?: string) {
    return this.prisma.inventoryTransaction.create({
      data: { itemId, type: 'USE', quantity, beforeQty: 0, afterQty: 0, operatorId, ticketId, remark: remark || '确认使用' },
    });
  }

  async adjustStock(itemId: string, newQty: number, operatorId: string, remark?: string) {
    const item = await this.prisma.inventoryItem.findUnique({ where: { id: itemId } });
    if (!item) throw new Error('物料不存在');
    const delta = newQty - item.stockQty;
    await this.prisma.inventoryItem.update({ where: { id: itemId }, data: { stockQty: newQty } });
    return this.prisma.inventoryTransaction.create({
      data: { itemId, type: 'ADJUST', quantity: Math.abs(delta), beforeQty: item.stockQty, afterQty: newQty, operatorId, remark: remark || '盘点调整: ' + item.stockQty + ' → ' + newQty },
    });
  }

  // ========== 调拨流程 ==========
  async createTransfer(data: any, requesterId: string) {
    const item = await this.prisma.inventoryItem.findUnique({ where: { id: data.itemId } });
    if (!item) throw new Error('物料不存在');
    if (item.stockQty < data.quantity) throw new Error('库存不足：当前 ' + item.stockQty);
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
      return this.prisma.inventoryTransfer.update({ where: { id }, data: { status: 'REJECTED', approverId, approvedAt: new Date(), remark } });
    }
    await this.changeStock(transfer.itemId, -transfer.quantity, 'TRANSFER_OUT', approverId, { technicianId: transfer.toUserId, remark: '调出至' + (transfer.toLocation || '未知') });
    return this.prisma.inventoryTransfer.update({ where: { id }, data: { status: 'APPROVED', approverId, approvedAt: new Date(), remark }, include: { item: { select: { code: true, name: true } } } });
  }

  async completeTransfer(id: string, operatorId: string) {
    const transfer = await this.prisma.inventoryTransfer.findUnique({ where: { id }, include: { item: true } });
    if (!transfer) throw new Error('调拨单不存在');
    if (transfer.status !== 'APPROVED') throw new Error('调拨单未批准或已完成');
    await this.changeStock(transfer.itemId, transfer.quantity, 'TRANSFER_IN', operatorId, { remark: '从' + (transfer.fromLocation || '未知') + '调入' });
    return this.prisma.inventoryTransfer.update({ where: { id }, data: { status: 'COMPLETED', completedAt: new Date() } });
  }

  async cancelTransfer(id: string, userId: string) {
    const transfer = await this.prisma.inventoryTransfer.findUnique({ where: { id } });
    if (!transfer) throw new Error('调拨单不存在');
    if (!['PENDING'].includes(transfer.status)) throw new Error('只有待审核的调拨单可以取消');
    return this.prisma.inventoryTransfer.update({ where: { id }, data: { status: 'CANCELLED', remark: '申请人取消' } });
  }

  async listTransfers(query: any) {
    const { page = 1, pageSize = 20, status, itemId, startDate, endDate } = query;
    const where: any = {};
    if (status) where.status = status;
    if (itemId) where.itemId = itemId;
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }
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
    const { page = 1, pageSize = 20, itemId, technicianId, type, startDate, endDate, ticketId } = query;
    const where: any = {};
    if (itemId) where.itemId = itemId;
    if (technicianId) where.technicianId = technicianId;
    if (ticketId) where.ticketId = ticketId;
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

  // ========== 导出 CSV ==========
  async exportTransactionsCsv(query: any) {
    const { itemId, technicianId, type, startDate, endDate } = query;
    const where: any = {};
    if (itemId) where.itemId = itemId;
    if (technicianId) where.technicianId = technicianId;
    if (type) where.type = type;
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }
    const list = await this.prisma.inventoryTransaction.findMany({
      where, orderBy: { createdAt: 'desc' },
      include: {
        item: { select: { code: true, name: true, unit: true } },
        operator: { select: { realName: true } },
        technician: { select: { realName: true } },
        ticket: { select: { ticketNo: true } },
      },
    });
    const header = '时间,物料编码,物料名称,类型,数量,库存变化,操作人,领用工单,序列号,备注';
    const rows = list.map(r => [
      dayjs(r.createdAt).format('YYYY-MM-DD HH:mm:ss'),
      r.item?.code || '', r.item?.name || '',
      this.typeMap[r.type] || r.type,
      String(r.quantity),
      r.beforeQty + ' → ' + r.afterQty,
      r.operator?.realName || '',
      r.ticket?.ticketNo || '',
      r.serialNo || '',
      (r.remark || '').replace(/"/g, '""'),
    ].map(v => '"' + String(v) + '"').join(','));
    return [header, ...rows].join('\\n');
  }

  async exportRequisitionsCsv(query: any) {
    const { status, type, requesterId, startDate, endDate } = query;
    const where: any = {};
    if (status) where.status = status;
    if (type) where.type = type;
    if (requesterId) where.requesterId = requesterId;
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }
    const list = await this.prisma.requisition.findMany({
      where, orderBy: { createdAt: 'desc' },
      include: {
        items: { include: { item: { select: { code: true, name: true, unit: true } } } },
        requester: { select: { realName: true } },
        approver: { select: { realName: true } },
      },
    });
    const header = '类型,申请人,物料详情,数量,状态,审批人,备注,申请时间,审批时间';
    const rows = list.map(r => {
      const itemDetails = r.items.map(i => (i.item?.name || '') + '(' + i.quantity + (i.item?.unit || '') + ')').join('; ');
      const itemQty = r.items.reduce((s, i) => s + i.quantity, 0);
      return [
        this.reqTypeMap[r.type] || r.type,
        r.requester?.realName || '',
        itemDetails,
        String(itemQty),
        this.reqStatusMap[r.status] || r.status,
        r.approver?.realName || '-',
        (r.remark || '').replace(/"/g, '""'),
        dayjs(r.createdAt).format('YYYY-MM-DD HH:mm'),
        r.approvedAt ? dayjs(r.approvedAt).format('YYYY-MM-DD HH:mm') : '-',
      ].map(v => '"' + String(v) + '"').join(',');
    });
    return [header, ...rows].join('\\n');
  }

  async exportTransfersCsv(query: any) {
    const { status, startDate, endDate } = query;
    const where: any = {};
    if (status) where.status = status;
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }
    const list = await this.prisma.inventoryTransfer.findMany({
      where, orderBy: { createdAt: 'desc' },
      include: {
        item: { select: { code: true, name: true, unit: true } },
        requester: { select: { realName: true } },
        approver: { select: { realName: true } },
        toUser: { select: { realName: true } },
      },
    });
    const header = '时间,物料编码,物料名称,数量,调出位置,调入位置,接收人,申请人,状态,原因';
    const rows = list.map(r => [
      dayjs(r.createdAt).format('YYYY-MM-DD HH:mm'),
      r.item?.code || '', r.item?.name || '',
      String(r.quantity),
      r.fromLocation || '', r.toLocation || '',
      r.toUser?.realName || '-',
      r.requester?.realName || '',
      this.transferStatusMap[r.status] || r.status,
      (r.reason || '').replace(/"/g, '""'),
    ].map(v => '"' + String(v) + '"').join(','));
    return [header, ...rows].join('\\n');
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

  async getMyStock(userId: string) {
    const stock = await this.prisma.technicianInventory.findMany({
      where: { userId, quantity: { gt: 0 } },
      include: { item: { select: { id: true, code: true, name: true, unit: true, category: true, specification: true } } },
      orderBy: { updatedAt: 'desc' },
    });
    return stock;
  }

  async createRequisition(data: { items: Array<{ itemId: string; quantity: number }>; remark?: string; ticketId?: string }, requesterId: string) {
    if (!data.items || data.items.length === 0) throw new Error('请至少选择一种物料');
    for (const item of data.items) {
      const inv = await this.prisma.inventoryItem.findUnique({ where: { id: item.itemId } });
      if (!inv) throw new Error('物料不存在');
      if (inv.stockQty < item.quantity) throw new Error('物料 ' + inv.name + ' 库存不足：当前 ' + inv.stockQty + '，需要 ' + item.quantity);
    }
    const req = await this.prisma.requisition.create({
      data: {
        type: 'REQUISITION', requesterId, remark: data.remark || '领用申请', ticketId: data.ticketId,
        items: { create: data.items.map(i => ({ itemId: i.itemId, quantity: i.quantity })) },
      },
      include: {
        items: { include: { item: { select: { code: true, name: true, unit: true } } } },
        requester: { select: { realName: true } },
      },
    });
    this.logger.log('领用申请创建: ' + req.id + ' by ' + requesterId);
    return req;
  }

  async createReturnRequest(data: { items: Array<{ itemId: string; quantity: number }>; remark?: string }, requesterId: string) {
    if (!data.items || data.items.length === 0) throw new Error('请至少选择一种物料');
    for (const item of data.items) {
      const techStock = await this.prisma.technicianInventory.findUnique({
        where: { itemId_userId: { itemId: item.itemId, userId: requesterId } },
      });
      if (!techStock || techStock.quantity < item.quantity) {
        const inv = await this.prisma.inventoryItem.findUnique({ where: { id: item.itemId } });
        throw new Error('物料 ' + (inv?.name || item.itemId) + ' 个人库存不足：持有 ' + (techStock?.quantity || 0) + '，需要退还 ' + item.quantity);
      }
    }
    const req = await this.prisma.requisition.create({
      data: {
        type: 'RETURN', requesterId, remark: data.remark || '退还申请',
        items: { create: data.items.map(i => ({ itemId: i.itemId, quantity: i.quantity })) },
      },
      include: {
        items: { include: { item: { select: { code: true, name: true, unit: true } } } },
        requester: { select: { realName: true } },
      },
    });
    this.logger.log('退还申请创建: ' + req.id + ' by ' + requesterId);
    return req;
  }

  async approveRequisition(id: string, approverId: string, approved: boolean, items?: Array<{ itemId: string; approvedQty: number }>, rejectReason?: string) {
    const req = await this.prisma.requisition.findUnique({
      where: { id }, include: { items: { include: { item: true } } },
    });
    if (!req) throw new Error('申请单不存在');
    if (req.status !== 'PENDING') throw new Error('该申请已处理');

    if (!approved) {
      return this.prisma.requisition.update({
        where: { id },
        data: { status: 'REJECTED', approverId, approvedAt: new Date(), rejectReason: rejectReason || '审批拒绝' },
      });
    }

    for (const reqItem of req.items) {
      let approvedQty = reqItem.quantity;
      if (items) {
        const override = items.find(i => i.itemId === reqItem.itemId);
        if (override) approvedQty = override.approvedQty;
      }
      if (approvedQty <= 0) continue;

      if (req.type === 'REQUISITION') {
        const inv = await this.prisma.inventoryItem.findUnique({ where: { id: reqItem.itemId } });
        if (!inv || inv.stockQty < approvedQty) throw new Error('物料 ' + (inv?.name || '') + ' 库存不足');
        await this.prisma.inventoryItem.update({ where: { id: reqItem.itemId }, data: { stockQty: inv.stockQty - approvedQty } });
        await this.prisma.inventoryTransaction.create({
          data: { itemId: reqItem.itemId, type: 'OUTBOUND', quantity: approvedQty, beforeQty: inv.stockQty, afterQty: inv.stockQty - approvedQty, operatorId: approverId, technicianId: req.requesterId, remark: '审批出库' },
        });
        await this.prisma.technicianInventory.upsert({
          where: { itemId_userId: { itemId: reqItem.itemId, userId: req.requesterId } },
          create: { itemId: reqItem.itemId, userId: req.requesterId, quantity: approvedQty },
          update: { quantity: { increment: approvedQty } },
        });
      } else if (req.type === 'RETURN') {
        const techStock = await this.prisma.technicianInventory.findUnique({
          where: { itemId_userId: { itemId: reqItem.itemId, userId: req.requesterId } },
        });
        if (!techStock || techStock.quantity < approvedQty) throw new Error('师傅个人库存不足');
        await this.prisma.technicianInventory.update({
          where: { itemId_userId: { itemId: reqItem.itemId, userId: req.requesterId } },
          data: { quantity: techStock.quantity - approvedQty },
        });
        const inv = await this.prisma.inventoryItem.findUnique({ where: { id: reqItem.itemId } });
        await this.prisma.inventoryItem.update({ where: { id: reqItem.itemId }, data: { stockQty: (inv?.stockQty || 0) + approvedQty } });
        await this.prisma.inventoryTransaction.create({
          data: { itemId: reqItem.itemId, type: 'RETURN', quantity: approvedQty, beforeQty: inv?.stockQty || 0, afterQty: (inv?.stockQty || 0) + approvedQty, operatorId: approverId, technicianId: req.requesterId, remark: '审批退还入库' },
        });
      }
    }

    if (items) {
      for (const item of items) {
        await this.prisma.requisitionItem.updateMany({
          where: { requisitionId: id, itemId: item.itemId },
          data: { approvedQty: item.approvedQty },
        });
      }
    }

    return this.prisma.requisition.update({
      where: { id },
      data: { status: 'APPROVED', approverId, approvedAt: new Date() },
    });
  }

  async useFromStock(data: { itemId: string; quantity: number; ticketId?: string; remark?: string }, userId: string) {
    const techStock = await this.prisma.technicianInventory.findUnique({
      where: { itemId_userId: { itemId: data.itemId, userId } },
    });
    if (!techStock || techStock.quantity < data.quantity) {
      const inv = await this.prisma.inventoryItem.findUnique({ where: { id: data.itemId } });
      throw new Error('个人库存不足：持有 ' + (techStock?.quantity || 0) + ' ' + (inv?.unit || '个') + '，需要 ' + data.quantity);
    }
    await this.prisma.technicianInventory.update({
      where: { itemId_userId: { itemId: data.itemId, userId } },
      data: { quantity: techStock.quantity - data.quantity },
    });
    return this.prisma.inventoryTransaction.create({
      data: { itemId: data.itemId, type: 'USE', quantity: data.quantity, beforeQty: techStock.quantity, afterQty: techStock.quantity - data.quantity, operatorId: userId, technicianId: userId, ticketId: data.ticketId, remark: data.remark || '工单使用' },
    });
  }

  async listRequisitions(query: any) {
    const { page = 1, pageSize = 20, status, type, requesterId, startDate, endDate } = query;
    const where: any = {};
    if (status) where.status = status;
    if (type) where.type = type;
    if (requesterId) where.requesterId = requesterId;
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }
    const skip = (Number(page) - 1) * Number(pageSize);
    const [list, total] = await Promise.all([
      this.prisma.requisition.findMany({
        where, skip, take: Number(pageSize), orderBy: { createdAt: 'desc' },
        include: {
          items: { include: { item: { select: { code: true, name: true, unit: true } } } },
          requester: { select: { id: true, realName: true } },
          approver: { select: { id: true, realName: true } },
        },
      }),
      this.prisma.requisition.count({ where }),
    ]);
    return { list, total, page: Number(page), pageSize: Number(pageSize) };
  }
}
