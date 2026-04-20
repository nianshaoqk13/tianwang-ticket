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

  @Get('trend')
  @ApiOperation({ summary: '工单趋势' })
  async trend(@Query('days') days?: string) {
    const data = await this.dashboardService.trend(Number(days) || 7);
    return { code: 0, data };
  }

  @Get('types')
  @ApiOperation({ summary: '工单类型分布' })
  async typeDistribution() {
    const data = await this.dashboardService.typeDistribution();
    return { code: 0, data };
  }

  @Get('recent')
  @ApiOperation({ summary: '最近工单' })
  async recent(@Query('limit') limit?: string) {
    const data = await this.dashboardService.recentTickets(Number(limit) || 10);
    return { code: 0, data };
  }

  @Get('technicians')
  @ApiOperation({ summary: '技术员工作量统计' })
  async technicianStats() {
    const data = await this.dashboardService.technicianStats();
    return { code: 0, data };
  }
}
