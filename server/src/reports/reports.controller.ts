import { Controller, Get, Query, Res, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../common/guards/auth.guard';
import { Response } from 'express';
import * as dayjs from 'dayjs';

@ApiTags('报表')
@Controller('reports')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ReportsController {
  constructor(private reportsService: ReportsService) {}

  @Get('tickets')
  @ApiOperation({ summary: '工单报表' })
  async ticketReport(
    @Query('range') range: string = '7days',
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('solutionCategory') solutionCategory?: string,
  ) {
    const data = await this.reportsService.ticketReport(range, startDate, endDate, solutionCategory);
    return { code: 0, data };
  }

  @Get('employees')
  @ApiOperation({ summary: '员工报表' })
  async employeeReport(
    @Query('range') range: string = '7days',
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const data = await this.reportsService.employeeReport(range, startDate, endDate);
    return { code: 0, data };
  }

  @Get('tickets/export')
  @ApiOperation({ summary: '导出工单报表 CSV' })
  async exportTickets(
    @Res() res: Response,
    @Query('range') range: string = '7days',
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('solutionCategory') solutionCategory?: string,
    @Query('status') status?: string,
    @Query('type') type?: string,
    @Query('priority') priority?: string,
    @Query('keyword') keyword?: string,
    @Query('categoryId') categoryId?: string,
    @Query('assigneeId') assigneeId?: string,
  ) {
    const filters = { status, type, priority, keyword, categoryId, assigneeId };
    const csv = await this.reportsService.exportTicketsCsv(range, startDate, endDate, solutionCategory, filters);
    const filename = '工单报表_' + dayjs().format('YYYYMMDDHHmm') + '.csv';
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename*=UTF-8\'\'' + encodeURIComponent(filename));
    res.send('\uFEFF' + csv);
  }

  @Get('employees/export')
  @ApiOperation({ summary: '导出员工报表 CSV' })
  async exportEmployees(
    @Res() res: Response,
    @Query('range') range: string = '7days',
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const csv = await this.reportsService.exportEmployeesCsv(range, startDate, endDate);
    const filename = '员工报表_' + dayjs().format('YYYYMMDDHHmm') + '.csv';
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename*=UTF-8\'\'' + encodeURIComponent(filename));
    res.send('\uFEFF' + csv);
  }
}
