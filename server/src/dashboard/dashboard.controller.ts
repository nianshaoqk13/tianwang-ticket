import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../common/guards/auth.guard';

@ApiTags('仪表盘')
@Controller('dashboard')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class DashboardController {
  constructor(private dashboardService: DashboardService) {}

  @Get('stats')
  @ApiOperation({ summary: '统计数据' })
  async stats() {
    const data = await this.dashboardService.stats();
    return { code: 0, data };
  }

  @Get('recent')
  @ApiOperation({ summary: '最近工单' })
  async recent(@Query('limit') limit?: string) {
    const data = await this.dashboardService.recentTickets(Number(limit) || 10);
    return { code: 0, data };
  }
}
