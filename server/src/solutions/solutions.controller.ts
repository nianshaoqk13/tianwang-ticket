import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SolutionsService } from './solutions.service';
import { JwtAuthGuard } from '../common/guards/auth.guard';

@ApiTags('处理方案模板')
@Controller('solutions')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class SolutionsController {
  constructor(private readonly solutionsService: SolutionsService) {}

  @Get()
  @ApiOperation({ summary: '获取启用的方案列表' })
  async list() {
    const data = await this.solutionsService.list();
    return { code: 0, data };
  }

  @Get('all')
  @ApiOperation({ summary: '获取全部方案（含禁用）' })
  async listAll() {
    const data = await this.solutionsService.listAll();
    return { code: 0, data };
  }

  @Post()
  @ApiOperation({ summary: '新增方案' })
  async create(@Body() body: { name: string; category?: string; sortOrder?: number }) {
    const data = await this.solutionsService.create(body);
    return { code: 0, data, message: '创建成功' };
  }

  @Put(':id')
  @ApiOperation({ summary: '更新方案' })
  async update(@Param('id') id: string, @Body() body: { name?: string; category?: string; sortOrder?: number; isActive?: boolean }) {
    const data = await this.solutionsService.update(id, body);
    return { code: 0, data, message: '更新成功' };
  }

  @Delete(':id')
  @ApiOperation({ summary: '删除方案' })
  async delete(@Param('id') id: string) {
    const data = await this.solutionsService.delete(id);
    return { code: 0, data, message: '已删除' };
  }
}
