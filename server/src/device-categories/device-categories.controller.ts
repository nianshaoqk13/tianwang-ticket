import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards, Request, HttpException, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { DeviceCategoriesService } from './device-categories.service';
import { JwtAuthGuard } from '../common/guards/auth.guard';

@ApiTags('设备分类')
@Controller('device-categories')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class DeviceCategoriesController {
  constructor(private service: DeviceCategoriesService) {}

  @Get('tree')
  @ApiOperation({ summary: '获取分类树' })
  async tree() {
    const data = await this.service.tree();
    return { code: 0, data };
  }

  @Get()
  @ApiOperation({ summary: '获取分类列表（平铺）' })
  async list() {
    const data = await this.service.list();
    return { code: 0, data };
  }

  @Get('regions')
  @ApiOperation({ summary: '获取区域列表（一级）含子项目' })
  async regions() {
    const data = await this.service.regions();
    return { code: 0, data };
  }

  @Get('projects/:regionId')
  @ApiOperation({ summary: '获取区域下的项目（二级）' })
  async projects(@Param('regionId') regionId: string) {
    const data = await this.service.projects(regionId);
    return { code: 0, data };
  }

  @Get(':id')
  @ApiOperation({ summary: '分类详情' })
  async detail(@Param('id') id: string) {
    const data = await this.service.detail(id);
    if (!data) throw new HttpException('分类不存在', HttpStatus.NOT_FOUND);
    return { code: 0, data };
  }

  @Post()
  @ApiOperation({ summary: '创建分类' })
  async create(@Body() body: any, @Request() req: any) {
    if (!['ADMIN', 'MANAGER'].includes(req.user.role)) throw new HttpException('权限不足', HttpStatus.FORBIDDEN);
    try {
      const data = await this.service.create(body);
      return { code: 0, data, message: '创建成功' };
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  @Put(':id')
  @ApiOperation({ summary: '更新分类' })
  async update(@Param('id') id: string, @Body() body: any, @Request() req: any) {
    if (!['ADMIN', 'MANAGER'].includes(req.user.role)) throw new HttpException('权限不足', HttpStatus.FORBIDDEN);
    const data = await this.service.update(id, body);
    return { code: 0, data, message: '更新成功' };
  }

  @Delete(':id')
  @ApiOperation({ summary: '删除分类' })
  async delete(@Param('id') id: string, @Request() req: any) {
    if (req.user.role !== 'ADMIN') throw new HttpException('权限不足', HttpStatus.FORBIDDEN);
    try {
      await this.service.delete(id);
      return { code: 0, message: '删除成功' };
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }
}
