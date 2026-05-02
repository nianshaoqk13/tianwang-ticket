import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards, Request, HttpException, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../common/guards/auth.guard';

@ApiTags('用户')
@Controller('users')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get()
  @ApiOperation({ summary: '用户列表' })
  async list(@Query() query: any, @Request() req: any) {
    if (!['ADMIN', 'MANAGER'].includes(req.user.role)) throw new HttpException('权限不足', HttpStatus.FORBIDDEN);
    const data = await this.usersService.list(query);
    return { code: 0, data };
  }

  @Get('technicians')
  @ApiOperation({ summary: '获取技术人员列表' })
  async technicians() {
    const data = await this.usersService.technicians();
    return { code: 0, data };
  }

  // ⚠️ 具体路由必须在 :id 之前，否则会被 :id 拦截

  @Post('location')
  @ApiOperation({ summary: '上报我的位置' })
  async updateLocation(@Body() body: any, @Request() req: any) {
    await this.usersService.updateLocation(req.user.userId, body.latitude, body.longitude);
    return { code: 0, message: 'ok' };
  }

  @Get('locations')
  @ApiOperation({ summary: '获取所有技术员位置' })
  async getLocations(@Request() req: any) {
    const data = await this.usersService.getLocations(req.user.userId);
    return { code: 0, data };
  }


  @Get('teams')
  @ApiOperation({ summary: '获取员工分组列表（含成员）' })
  async getTeams() {
    const data = await this.usersService.getTeams();
    return { code: 0, data };
  }

  @Post('teams')
  @ApiOperation({ summary: '创建员工分组' })
  async createTeam(@Body() body: { name: string; leaderId: string }, @Request() req: any) {
    if (!['ADMIN', 'MANAGER'].includes(req.user.role)) throw new HttpException('权限不足', HttpStatus.FORBIDDEN);
    try {
      const data = await this.usersService.createTeam(body);
      return { code: 0, data, message: '分组已创建' };
    } catch (e: any) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  @Put('teams/:id')
  @ApiOperation({ summary: '更新员工分组' })
  async updateTeam(@Param('id') id: string, @Body() body: { name?: string; leaderId?: string }, @Request() req: any) {
    if (!['ADMIN', 'MANAGER'].includes(req.user.role)) throw new HttpException('权限不足', HttpStatus.FORBIDDEN);
    try {
      const data = await this.usersService.updateTeam(id, body);
      return { code: 0, data, message: '分组已更新' };
    } catch (e: any) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  @Delete('teams/:id')
  @ApiOperation({ summary: '删除员工分组' })
  async deleteTeam(@Param('id') id: string, @Request() req: any) {
    if (!['ADMIN', 'MANAGER'].includes(req.user.role)) throw new HttpException('权限不足', HttpStatus.FORBIDDEN);
    await this.usersService.deleteTeam(id);
    return { code: 0, message: '分组已删除' };
  }

  @Put('teams/:id/members')
  @ApiOperation({ summary: '设置分组成员' })
  async updateTeamMembers(@Param('id') id: string, @Body() body: { userIds: string[] }, @Request() req: any) {
    if (!['ADMIN', 'MANAGER'].includes(req.user.role)) throw new HttpException('权限不足', HttpStatus.FORBIDDEN);
    await this.usersService.updateTeamMembers(id, body.userIds);
    return { code: 0, message: '成员已更新' };
  }

  @Delete('teams/members/:userId')
  @ApiOperation({ summary: '移出分组成员' })
  async removeTeamMember(@Param('userId') userId: string, @Request() req: any) {
    if (!['ADMIN', 'MANAGER'].includes(req.user.role)) throw new HttpException('权限不足', HttpStatus.FORBIDDEN);
    await this.usersService.removeTeamMember(userId);
    return { code: 0, message: '已移出' };
  }

  @Get(':id')
  @ApiOperation({ summary: '用户详情' })
  async detail(@Param('id') id: string) {
    const data = await this.usersService.detail(id);
    if (!data) throw new HttpException('用户不存在', HttpStatus.NOT_FOUND);
    return { code: 0, data };
  }

  @Post()
  @ApiOperation({ summary: '创建用户' })
  async create(@Body() body: any, @Request() req: any) {
    if (req.user.role !== 'ADMIN') throw new HttpException('权限不足', HttpStatus.FORBIDDEN);
    try {
      const data = await this.usersService.create(body);
      return { code: 0, data: { id: data.id, username: data.username }, message: '创建成功' };
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  @Put(':id')
  @ApiOperation({ summary: '更新用户' })
  async update(@Param('id') id: string, @Body() body: any, @Request() req: any) {
    if (req.user.role !== 'ADMIN') throw new HttpException('权限不足', HttpStatus.FORBIDDEN);
    await this.usersService.update(id, body);
    return { code: 0, message: '更新成功' };
  }

  @Delete(':id')
  @ApiOperation({ summary: '禁用用户' })
  async delete(@Param('id') id: string, @Request() req: any) {
    if (req.user.role !== 'ADMIN') throw new HttpException('权限不足', HttpStatus.FORBIDDEN);
    if (id === req.user.userId) throw new HttpException('不能禁用自己的账号', HttpStatus.BAD_REQUEST);
    await this.usersService.delete(id);
    return { code: 0, message: '已删除' };
  }

}