import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import * as dayjs from 'dayjs';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async stats() {
    const today = dayjs().startOf('day').toDate();
    const thisMonth = dayjs().startOf('month').toDate();

    const [totalTickets, pendingTickets, assignedTickets, inProgressTickets, completedTickets, closedTickets, todayTickets, monthTickets, urgentTickets, pendingReviewTickets, reopenedTickets, deviceStats, avgCloseTime] = await Promise.all([
      this.prisma.ticket.count(),
      this.prisma.ticket.count({ where: { status: 'PENDING' } }),
      this.prisma.ticket.count({ where: { status: 'ASSIGNED' } }),
      this.prisma.ticket.count({ where: { status: 'IN_PROGRESS' } }),
      this.prisma.ticket.count({ where: { status: 'COMPLETED' } }),
      this.prisma.ticket.count({ where: { status: 'CLOSED' } }),
      this.prisma.ticket.count({ where: { createdAt: { gte: today } } }),
      this.prisma.ticket.count({ where: { createdAt: { gte: thisMonth } } }),
      this.prisma.ticket.count({ where: { priority: 'URGENT', status: { notIn: ['COMPLETED', 'CLOSED'] } } }),
      this.prisma.ticket.count({ where: { status: 'PENDING_REVIEW' } }),
      this.prisma.ticket.count({ where: { status: 'REOPENED' } }),
      this.prisma.device.groupBy({ by: ['status'], _count: true }),
      // Average close time for closed tickets this month
      this.prisma.ticket.findMany({
        where: { status: 'CLOSED', updatedAt: { gte: thisMonth } },
        select: { createdAt: true, updatedAt: true },
        take: 100,
      }),
    ]);

    const devices: any = { total: 0, online: 0, offline: 0, fault: 0, maintenance: 0 };
    deviceStats.forEach(d => {
      devices.total += d._count;
      if (d.status === 'ONLINE') devices.online = d._count;
      if (d.status === 'OFFLINE') devices.offline = d._count;
      if (d.status === 'FAULT') devices.fault = d._count;
      if (d.status === 'MAINTENANCE') devices.maintenance = d._count;
    });
    devices.onlineRate = devices.total > 0 ? Math.round(devices.online / devices.total * 100) : 0;

    // Calculate average resolution time in hours
    let avgResolveHours = 0;
    if (avgCloseTime.length > 0) {
      const totalMs = avgCloseTime.reduce((sum, t) => sum + (t.updatedAt.getTime() - t.createdAt.getTime()), 0);
      avgResolveHours = Math.round(totalMs / avgCloseTime.length / 3600000 * 10) / 10;
    }

    const activeTickets = pendingTickets + assignedTickets + inProgressTickets + pendingReviewTickets + reopenedTickets;
    const completionRate = totalTickets > 0 ? Math.round((closedTickets + completedTickets) / totalTickets * 100) : 0;

    return {
      tickets: {
        total: totalTickets,
        pending: pendingTickets,
        assigned: assignedTickets,
        inProgress: inProgressTickets,
        pendingReview: pendingReviewTickets,
        completed: completedTickets,
        closed: closedTickets,
        reopened: reopenedTickets,
        today: todayTickets,
        month: monthTickets,
        urgent: urgentTickets,
        active: activeTickets,
        completionRate,
      },
      devices,
      performance: {
        avgResolveHours,
        completionRate,
      },
    };
  }

  async recentTickets(limit = 10) {
    return this.prisma.ticket.findMany({
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true, ticketNo: true, title: true, type: true, priority: true,
        status: true, assigneeId: true, createdAt: true, updatedAt: true,
        creator: { select: { realName: true } },
        assignee: { select: { realName: true } },
        device: { select: { code: true, name: true, location: true } },
      },
    });
  }

  async trend(days: number = 7) {
    const now = dayjs();
    const start = now.subtract(days - 1, 'day').startOf('day').toDate();

    const tickets = await this.prisma.ticket.findMany({
      where: { createdAt: { gte: start } },
      select: { createdAt: true, status: true, type: true },
    });

    const closedTickets = await this.prisma.ticket.findMany({
      where: { status: 'CLOSED', updatedAt: { gte: start } },
      select: { updatedAt: true },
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
        trendMap[key].created++;
      }
    });

    closedTickets.forEach(t => {
      const key = dayjs(t.updatedAt).format('YYYY-MM-DD');
      if (trendMap[key]) trendMap[key].completed++;
    });

    return Object.values(trendMap);
  }

  async typeDistribution() {
    const types = await this.prisma.ticket.groupBy({
      by: ['type'],
      _count: true,
      where: { status: { notIn: ['CLOSED'] } },
    });

    const typeLabels: Record<string, string> = {
      FAULT_REPAIR: '故障维修', REGULAR_MAINT: '定期维护', EMERGENCY: '紧急抢修',
      INSPECTION: '巡检', UPGRADE: '升级改造', NEW_BUILD: '新建建设', OTHER: '其他',
    };

    return types.map(t => ({
      name: typeLabels[t.type] || t.type,
      value: t._count,
    }));
  }

  async technicianStats() {
    const technicians = await this.prisma.user.findMany({
      where: { role: 'TECHNICIAN', isActive: true },
      select: {
        id: true, realName: true,
        _count: {
          select: {
            assignedTickets: { where: { status: { in: ['IN_PROGRESS', 'ASSIGNED'] } } },
          },
        },
      },
    });

    const closedCounts = await Promise.all(
      technicians.map(t =>
        this.prisma.ticket.count({
          where: { assigneeId: t.id, status: 'CLOSED' },
        }),
      ),
    );

    return technicians.map((t, i) => ({
      id: t.id,
      realName: t.realName,
      activeTickets: t._count.assignedTickets,
      closedTickets: closedCounts[i],
    }));
  }
}
