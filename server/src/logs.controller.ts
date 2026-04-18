import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from './common/guards/auth.guard';
import { PrismaService } from './common/prisma.service';

@ApiTags('操作日志')
@Controller('logs')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class LogsController {
  constructor(private prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: '操作日志列表' })
  async list(
    @Query('page') page: string = '1',
    @Query('pageSize') pageSize: string = '20',
    @Query('ticketId') ticketId?: string,
    @Query('action') action?: string,
    @Query('userId') userId?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const where: any = {};
    if (ticketId) where.ticketId = ticketId;
    if (action) where.action = action;
    if (userId) where.userId = userId;
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    const skip = (Number(page) - 1) * Number(pageSize);
    const [list, total] = await Promise.all([
      this.prisma.operationLog.findMany({
        where, skip, take: Number(pageSize),
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, realName: true, role: true } },
          ticket: { select: { id: true, ticketNo: true, title: true } },
        },
      }),
      this.prisma.operationLog.count({ where }),
    ]);

    return { code: 0, data: { list, total, page: Number(page), pageSize: Number(pageSize) } };
  }
}
