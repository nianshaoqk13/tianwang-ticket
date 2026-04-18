import { Controller, Post, Get, Put, Body, UseGuards, Request, HttpException, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from '../common/guards/auth.guard';

@ApiTags('认证')
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('login')
  @ApiOperation({ summary: '账号密码登录' })
  async login(@Body() body: { username: string; password: string }) {
    try {
      const data = await this.authService.login(body.username, body.password);
      return { code: 0, data };
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.UNAUTHORIZED);
    }
  }

  @Post('register')
  @ApiOperation({ summary: '注册账号' })
  async register(@Body() body: { username: string; password: string; realName: string; phone?: string; department?: string }) {
    try {
      const data = await this.authService.register(body);
      return { code: 0, data };
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  @Post('wx-login')
  @ApiOperation({ summary: '微信小程序登录' })
  async wxLogin(@Body() body: { code: string; realName?: string; phone?: string }) {
    try {
      const data = await this.authService.wxLogin(body.code, body.realName, body.phone);
      return { code: 0, data };
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '获取个人信息' })
  async getProfile(@Request() req: any) {
    const data = await this.authService.getProfile(req.user.userId);
    return { code: 0, data };
  }

  @Put('profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '更新个人信息' })
  async updateProfile(@Request() req: any, @Body() body: { realName?: string; phone?: string; avatar?: string }) {
    await this.authService.updateProfile(req.user.userId, body);
    return { code: 0, message: '更新成功' };
  }

  @Post('bind-wx')
  @ApiOperation({ summary: '绑定微信到系统账号' })
  async bindWx(@Body() body: { code: string; username: string; password: string }) {
    try {
      const data = await this.authService.bindWxAccount(body.code, body.username, body.password);
      return { code: 0, data };
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

}
