import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../common/prisma.service';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  private generateToken(userId: string, role: string) {
    return this.jwtService.sign({ userId, role });
  }

  async login(username: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { username } });
    if (!user || !user.isActive) throw new UnauthorizedException('用户名或密码错误');

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) throw new UnauthorizedException('用户名或密码错误');

    return {
      token: this.generateToken(user.id, user.role),
      user: {
        id: user.id, username: user.username, realName: user.realName,
        role: user.role, avatar: user.avatar, phone: user.phone, department: user.department,
      },
    };
  }

  async register(data: { username: string; password: string; realName: string; phone?: string; department?: string }) {
    const exists = await this.prisma.user.findUnique({ where: { username: data.username } });
    if (exists) throw new ConflictException('用户名已存在');

    const hashed = await bcrypt.hash(data.password, 10);
    const user = await this.prisma.user.create({
      data: { ...data, password: hashed },
    });

    return {
      token: this.generateToken(user.id, user.role),
      user: { id: user.id, username: user.username, realName: user.realName, role: user.role },
    };
  }

  async wxLogin(code: string, realName?: string, phone?: string) {
    const appId = process.env.WX_APPID;
    const secret = process.env.WX_SECRET;
    if (!appId || !secret) throw new UnauthorizedException('微信登录未配置');

    const res = await fetch(
      `https://api.weixin.qq.com/sns/jscode2session?appid=${appId}&secret=${secret}&js_code=${code}&grant_type=authorization_code`,
    );
    const wxData: any = await res.json();
    if (!wxData.openid) throw new UnauthorizedException('微信授权失败');

    let user = await this.prisma.user.findUnique({ where: { wxOpenId: wxData.openid } });
    if (!user) {
      return { needsBinding: true };
    }

    const isWxAccount = user.username.startsWith('wx_');

    return {
      token: this.generateToken(user.id, user.role),
      user: {
        id: user.id, username: user.username, realName: user.realName,
        role: user.role, avatar: user.avatar, phone: user.phone, department: user.department,
      },
      isWxAccount,
    };
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true, username: true, realName: true, role: true,
        avatar: true, phone: true, department: true, createdAt: true,
        _count: { select: { createdTickets: true, assignedTickets: true } },
      },
    });
    if (!user) throw new UnauthorizedException('用户不存在');
    return user;
  }

  async updateProfile(userId: string, data: { realName?: string; phone?: string; department?: string; avatar?: string }) {
    return this.prisma.user.update({
      where: { id: userId },
      data,
      select: { id: true, username: true, realName: true, role: true, avatar: true, phone: true, department: true },
    });
  }

  async changePassword(userId: string, oldPassword: string, newPassword: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('用户不存在');

    const valid = await bcrypt.compare(oldPassword, user.password);
    if (!valid) throw new UnauthorizedException('原密码错误');

    const hashed = await bcrypt.hash(newPassword, 10);
    await this.prisma.user.update({ where: { id: userId }, data: { password: hashed } });
    return { message: '密码修改成功' };
  }

  async bindWxAccount(userId: string, code: string) {
    const appId = process.env.WX_APPID;
    const secret = process.env.WX_SECRET;
    if (!appId || !secret) throw new UnauthorizedException('微信登录未配置');

    const res = await fetch(
      `https://api.weixin.qq.com/sns/jscode2session?appid=${appId}&secret=${secret}&js_code=${code}&grant_type=authorization_code`,
    );
    const wxData: any = await res.json();
    if (!wxData.openid) throw new UnauthorizedException('微信授权失败');

    // Check if this openid is already bound to another user
    const existing = await this.prisma.user.findUnique({ where: { wxOpenId: wxData.openid } });
    if (existing && existing.id !== userId) throw new ConflictException('该微信已绑定其他账号');

    await this.prisma.user.update({ where: { id: userId }, data: { wxOpenId: wxData.openid } });
    return { message: '绑定成功' };
  }
}
