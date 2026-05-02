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
  @ApiOperation({ summary: '统计数据（含优先级/类型分布）' })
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

  @Get('regions')
  @ApiOperation({ summary: '区域设备分布' })
  async regionDistribution() {
    const data = await this.dashboardService.regionDistribution();
    return { code: 0, data };
  }

  @Get('priorities')
  @ApiOperation({ summary: '工单优先级分布' })
  async priorityDistribution() {
    const data = await this.dashboardService.priorityDistribution();
    return { code: 0, data };
  }

  @Get('aging')
  @ApiOperation({ summary: '工单时效分析' })
  async ticketAging() {
    const data = await this.dashboardService.ticketAging();
    return { code: 0, data };
  }

  @Get('technician-ranking')
  @ApiOperation({ summary: '技术员完成率排行' })
  async technicianRanking() {
    const data = await this.dashboardService.technicianRanking();
    return { code: 0, data };
  }

  @Get('today')
  @ApiOperation({ summary: '今日实时统计' })
  async todaySummary() {
    const data = await this.dashboardService.todaySummary();
    return { code: 0, data };
  }

  @Get('project-stats')
  @ApiOperation({ summary: '按项目统计在线率' })
  async projectStats() {
    const data = await this.dashboardService.projectStats();
    return { code: 0, data };
  }


  @Get('today-steps')
  @ApiOperation({ summary: '今日各步骤完成统计' })
  async todayStepStats(@Query('permissionGroup') permissionGroup?: string) {
    const data = await this.dashboardService.todayStepStats(permissionGroup || undefined);
    return { code: 0, data };
  }


  @Get('today-user-steps')
  @ApiOperation({ summary: '今日各人员步骤完成统计' })
  async todayUserStepStats() {
    const data = await this.dashboardService.todayUserStepStats();
    return { code: 0, data };
  }

}