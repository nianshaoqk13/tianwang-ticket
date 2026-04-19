import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import * as dayjs from 'dayjs';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async stats() {
    const today = dayjs().startOf('day').toDate();
    const thisMonth = dayjs().startOf('month').toDate();

    const [totalTickets, pendingTickets, inProgressTickets, completedTickets, todayTickets, monthTickets, urgentTickets, pendingReviewTickets, deviceStats] = await Promise.all([
      this.prisma.ticket.count(),
      this.prisma.ticket.count({ where: { status: 'PENDING' } }),
      this.prisma.ticket.count({ where: { status: 'IN_PROGRESS' } }),
      this.prisma.ticket.count({ where: { status: { in: ['COMPLETED', 'CLOSED'] } } }),
      this.prisma.ticket.count({ where: { createdAt: { gte: today } } }),
      this.prisma.ticket.count({ where: { createdAt: { gte: thisMonth } } }),
      this.prisma.ticket.count({ where: { priority: 'URGENT', status: { notIn: ['COMPLETED', 'CLOSED'] } } }),
      this.prisma.ticket.count({ where: { status: 'PENDING_REVIEW' } }),
      this.prisma.device.groupBy({ by: ['status'], _count: true }),
    ]);

    const devices = { total: 0, online: 0, offline: 0, fault: 0, maintenance: 0 };
    deviceStats.forEach(d => { devices.total += d._count; if (d.status === 'ONLINE') devices.online = d._count; if (d.status === 'OFFLINE') devices.offline = d._count; if (d.status === 'FAULT') devices.fault = d._count; if (d.status === 'MAINTENANCE') devices.maintenance = d._count; });

    return { tickets: { total: totalTickets, pending: pendingTickets, inProgress: inProgressTickets, completed: completedTickets, today: todayTickets, month: monthTickets, urgent: urgentTickets, pendingReview: pendingReviewTickets }, devices };
  }

  async recentTickets(limit = 10) {
    return this.prisma.ticket.findMany({
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        creator: { select: { realName: true } },
        assignee: { select: { realName: true } },
        device: { select: { code: true, name: true, location: true } },
      },
    });
  }

  // 最近N天的工单趋势
  async trend(days: number = 7) {
    const now = dayjs();
    const start = now.subtract(days - 1, 'day').startOf('day').toDate();

    const tickets = await this.prisma.ticket.findMany({
      where: { createdAt: { gte: start } },
      select: { createdAt: true, status: true, type: true },
    });

    const trendMap: Record<string, { date: string; total: number; completed: number; created: number }> = {};
    for (let i = 0; i < days; i++) {
      const d = now.subtract(days - 1 - i, 'day');
      const key = d.format('YYYY-MM-DD');
      trendMap[key] = { date: key, total: 0, completed: 0, created: 0 };
    }

    tickets.forEach(t => {
      const key = dayjs(t.createdAt).format('YYYY-MM-DD');
      if (trendMap[key]) {
        trendMap[key].total++;
        if (['COMPLETED', 'CLOSED'].includes(t.status)) trendMap[key].completed++;
      }
    });

    return Object.values(trendMap);
  }

  // 工单类型分布
  async typeDistribution() {
    const result = await this.prisma.ticket.groupBy({ by: ['type'], _count: true });
    const typeMap: Record<string, string> = {
      FAULT_REPAIR: '故障维修', REGULAR_MAINT: '定期维护', EMERGENCY: '紧急抢修',
      INSPECTION: '巡检', UPGRADE: '升级改造', NEW_BUILD: '新建建设', OTHER: '其他',
    };
    return result.map(r => ({ name: typeMap[r.type] || r.type, value: r._count }));
  }

}
