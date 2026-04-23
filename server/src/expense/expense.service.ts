import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import * as dayjs from 'dayjs';

const CATEGORY_LABELS: Record<string, string> = {
  TRAVEL: '交通费', MEAL: '餐饮费', ACCOMMODATION: '住宿费',
  MATERIAL: '材料费', TOOL: '工具费', COMMUNICATION: '通讯费',
  FUEL: '油费', OTHER: '其他',
};

@Injectable()
export class ExpenseService {
  constructor(private prisma: PrismaService) {}

  private async generateClaimNo(): Promise<string> {
    const today = dayjs().format('YYYYMMDD');
    const count = await this.prisma.expenseClaim.count({
      where: { createdAt: { gte: dayjs().startOf('day').toDate() } },
    });
    return 'BX-' + today + '-' + String(count + 1).padStart(4, '0');
  }

  async list(query: any, userId: string, role: string) {
    const { page = 1, pageSize = 20, status, creatorId, keyword, startDate, endDate } = query;
    const where: any = {};
    if (status) where.status = status;
    if (creatorId) where.creatorId = creatorId;
    if (keyword) {
      where.OR = [
        { claimNo: { contains: keyword } },
        { title: { contains: keyword } },
      ];
    }
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }
    if (!['ADMIN', 'MANAGER'].includes(role)) {
      where.creatorId = userId;
    }
    const [list, total] = await Promise.all([
      this.prisma.expenseClaim.findMany({
        where,
        include: {
          creator: { select: { id: true, realName: true, role: true } },
          approver: { select: { id: true, realName: true } },
          items: true,
          ticket: { select: { id: true, ticketNo: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (Number(page) - 1) * Number(pageSize),
        take: Number(pageSize),
      }),
      this.prisma.expenseClaim.count({ where }),
    ]);
    return { list, total, page: Number(page), pageSize: Number(pageSize) };
  }

  async detail(id: string) {
    const claim = await this.prisma.expenseClaim.findUnique({
      where: { id },
      include: {
        creator: { select: { id: true, realName: true, role: true, phone: true } },
        approver: { select: { id: true, realName: true } },
        items: true,
        ticket: { select: { id: true, ticketNo: true, title: true } },
      },
    });
    if (!claim) throw new Error('报销单不存在');
    return claim;
  }

  async create(data: any, userId: string) {
    const claimNo = await this.generateClaimNo();
    const totalAmount = (data.items || []).reduce((sum: number, i: any) => sum + (Number(i.amount) || 0), 0);
    return this.prisma.expenseClaim.create({
      data: {
        claimNo, title: data.title, totalAmount, creatorId: userId,
        ticketId: data.ticketId || null, remark: data.remark || null,
        attachments: data.attachments || [],
        items: {
          create: (data.items || []).map((item: any) => ({
            category: item.category, amount: Number(item.amount),
            expenseDate: new Date(item.expenseDate), description: item.description,
            receiptPhoto: item.receiptPhoto || null, location: item.location || null,
          })),
        },
      },
      include: { items: true },
    });
  }

  async update(id: string, data: any, userId: string) {
    const claim = await this.prisma.expenseClaim.findUnique({ where: { id } });
    if (!claim) throw new Error('报销单不存在');
    if (claim.status !== 'DRAFT' && claim.status !== 'REJECTED') throw new Error('只能编辑草稿或被拒绝的报销单');
    if (claim.creatorId !== userId) throw new Error('只能编辑自己的报销单');
    const totalAmount = (data.items || []).reduce((sum: number, i: any) => sum + (Number(i.amount) || 0), 0);
    await this.prisma.expenseItem.deleteMany({ where: { claimId: id } });
    return this.prisma.expenseClaim.update({
      where: { id },
      data: {
        title: data.title, totalAmount, ticketId: data.ticketId || null,
        remark: data.remark || null, attachments: data.attachments || [], status: 'DRAFT',
        items: {
          create: (data.items || []).map((item: any) => ({
            category: item.category, amount: Number(item.amount),
            expenseDate: new Date(item.expenseDate), description: item.description,
            receiptPhoto: item.receiptPhoto || null, location: item.location || null,
          })),
        },
      },
      include: { items: true },
    });
  }

  async submit(id: string, userId: string) {
    const claim = await this.prisma.expenseClaim.findUnique({ where: { id }, include: { items: true } });
    if (!claim) throw new Error('报销单不存在');
    if (claim.status !== 'DRAFT' && claim.status !== 'REJECTED') throw new Error('当前状态不能提交');
    if (claim.creatorId !== userId) throw new Error('只能提交自己的报销单');
    if (claim.items.length === 0) throw new Error('请先添加费用明细');
    return this.prisma.expenseClaim.update({ where: { id }, data: { status: 'SUBMITTED' } });
  }

  async approve(id: string, approverId: string, approved: boolean, rejectReason?: string) {
    const claim = await this.prisma.expenseClaim.findUnique({ where: { id } });
    if (!claim) throw new Error('报销单不存在');
    if (claim.status !== 'SUBMITTED') throw new Error('只能审批已提交的报销单');
    return this.prisma.expenseClaim.update({
      where: { id },
      data: { status: approved ? 'APPROVED' : 'REJECTED', approverId, approvedAt: new Date(), rejectReason: approved ? null : rejectReason },
    });
  }

  async pay(id: string) {
    const claim = await this.prisma.expenseClaim.findUnique({ where: { id } });
    if (!claim) throw new Error('报销单不存在');
    if (claim.status !== 'APPROVED') throw new Error('只能支付已批准的报销单');
    return this.prisma.expenseClaim.update({ where: { id }, data: { status: 'PAID', paidAt: new Date() } });
  }

  async cancel(id: string, userId: string) {
    const claim = await this.prisma.expenseClaim.findUnique({ where: { id } });
    if (!claim) throw new Error('报销单不存在');
    if (!['DRAFT', 'SUBMITTED'].includes(claim.status)) throw new Error('只能取消草稿或已提交的报销单');
    if (claim.creatorId !== userId) throw new Error('只能取消自己的报销单');
    return this.prisma.expenseClaim.update({ where: { id }, data: { status: 'CANCELLED' } });
  }

  async delete(id: string, userId: string, username: string) {
    if (!['admin', 'zhangjun'].includes(username)) throw new Error('权限不足');
    const claim = await this.prisma.expenseClaim.findUnique({ where: { id } });
    if (!claim) throw new Error('报销单不存在');
    await this.prisma.expenseClaim.delete({ where: { id } });
    return { deleted: true };
  }

  async stats(userId: string, role: string) {
    const where: any = {};
    if (!['ADMIN', 'MANAGER'].includes(role)) where.creatorId = userId;
    const [total, submitted, approved, paid, totalAmount] = await Promise.all([
      this.prisma.expenseClaim.count({ where }),
      this.prisma.expenseClaim.count({ where: { ...where, status: 'SUBMITTED' } }),
      this.prisma.expenseClaim.count({ where: { ...where, status: 'APPROVED' } }),
      this.prisma.expenseClaim.count({ where: { ...where, status: 'PAID' } }),
      this.prisma.expenseClaim.aggregate({ where: { ...where, status: { in: ['APPROVED', 'PAID'] } }, _sum: { totalAmount: true } }),
    ]);
    return { total, submitted, approved, paid, totalAmount: totalAmount._sum.totalAmount || 0 };
  }

  async monthlyReport(query: any) {
    const { year = dayjs().year(), month = dayjs().month() + 1 } = query;
    const start = dayjs(year + '-' + String(month).padStart(2, '0') + '-01').toDate();
    const end = dayjs(start).add(1, 'month').toDate();
    const claims = await this.prisma.expenseClaim.findMany({
      where: { status: { in: ['APPROVED', 'PAID'] }, createdAt: { gte: start, lt: end } },
      include: { creator: { select: { realName: true } }, items: true },
    });
    const byPerson: Record<string, { name: string; count: number; amount: number }> = {};
    const byCategory: Record<string, number> = {};
    claims.forEach(c => {
      const name = c.creator.realName;
      if (!byPerson[name]) byPerson[name] = { name, count: 0, amount: 0 };
      byPerson[name].count++;
      byPerson[name].amount += c.totalAmount;
      c.items.forEach(item => {
        const label = CATEGORY_LABELS[item.category] || item.category;
        byCategory[label] = (byCategory[label] || 0) + item.amount;
      });
    });
    return {
      year, month, totalClaims: claims.length,
      totalAmount: claims.reduce((s, c) => s + c.totalAmount, 0),
      byPerson: Object.values(byPerson),
      byCategory: Object.entries(byCategory).map(([name, amount]) => ({ name, amount })),
    };
  }

  categoryLabels() {
    return Object.entries(CATEGORY_LABELS).map(([value, label]) => ({ value, label }));
  }

  private readonly statusMap: Record<string, string> = {
    DRAFT: '草稿', SUBMITTED: '已提交', APPROVED: '已批准',
    REJECTED: '已拒绝', PAID: '已支付', CANCELLED: '已取消',
  };

  async exportCsv(query: any, userId: string, role: string) {
    const { status, creatorId, keyword, startDate, endDate } = query;
    const where: any = {};
    if (status) where.status = status;
    if (creatorId) where.creatorId = creatorId;
    if (keyword) {
      where.OR = [
        { claimNo: { contains: keyword } },
        { title: { contains: keyword } },
      ];
    }
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }
    if (!['ADMIN', 'MANAGER'].includes(role)) {
      where.creatorId = userId;
    }
    const list = await this.prisma.expenseClaim.findMany({
      where,
      include: {
        creator: { select: { realName: true } },
        approver: { select: { realName: true } },
        items: true,
        ticket: { select: { ticketNo: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    const header = '报销单号,标题,金额,状态,报销人,审批人,关联工单,创建时间,审批时间,支付时间';
    const rows = list.map(c => [
      c.claimNo,
      (c.title || '').replace(/"/g, '""'),
      String(c.totalAmount),
      this.statusMap[c.status] || c.status,
      c.creator?.realName || '',
      c.approver?.realName || '-',
      c.ticket?.ticketNo || '-',
      dayjs(c.createdAt).format('YYYY-MM-DD HH:mm'),
      c.approvedAt ? dayjs(c.approvedAt).format('YYYY-MM-DD HH:mm') : '-',
      c.paidAt ? dayjs(c.paidAt).format('YYYY-MM-DD HH:mm') : '-',
    ].map(v => '"' + String(v) + '"').join(','));
    return [header, ...rows].join('\n');
  }
}
