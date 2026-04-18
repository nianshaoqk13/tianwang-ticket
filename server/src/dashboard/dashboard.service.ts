import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import * as dayjs from 'dayjs';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async stats() {
    const today = dayjs().startOf('day').toDate();
    const thisMonth = dayjs().startOf('month').toDate();

    const [totalTickets, pendingTickets, inProgressTickets, completedTickets, todayTickets, monthTickets, urgentTickets, deviceStats] = await Promise.all([
      this.prisma.ticket.count(),
      this.prisma.ticket.count({ where: { status: 'PENDING' } }),
      this.prisma.ticket.count({ where: { status: 'IN_PROGRESS' } }),
      this.prisma.ticket.count({ where: { status: { in: ['COMPLETED', 'CLOSED'] } } }),
      this.prisma.ticket.count({ where: { createdAt: { gte: today } } }),
      this.prisma.ticket.count({ where: { createdAt: { gte: thisMonth } } }),
      this.prisma.ticket.count({ where: { priority: 'URGENT', status: { notIn: ['COMPLETED', 'CLOSED'] } } }),
      this.prisma.device.groupBy({ by: ['status'], _count: true }),
    ]);

    const devices = { total: 0, online: 0, offline: 0, fault: 0, maintenance: 0 };
    deviceStats.forEach(d => { devices.total += d._count; if (d.status === 'ONLINE') devices.online = d._count; if (d.status === 'OFFLINE') devices.offline = d._count; if (d.status === 'FAULT') devices.fault = d._count; if (d.status === 'MAINTENANCE') devices.maintenance = d._count; });

    return { tickets: { total: totalTickets, pending: pendingTickets, inProgress: inProgressTickets, completed: completedTickets, today: todayTickets, month: monthTickets, urgent: urgentTickets }, devices };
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
}
