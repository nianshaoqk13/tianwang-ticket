import { Injectable } from '@nestjs/common';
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
    if (!user || !user.isActive) throw new Error('用户名或密码错误');

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) throw new Error('用户名或密码错误');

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
    if (exists) throw new Error('用户名已存在');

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
    if (!appId || !secret) throw new Error('微信登录未配置');

    const res = await fetch(
      `https://api.weixin.qq.com/sns/jscode2session?appid=${appId}&secret=${secret}&js_code=${code}&grant_type=authorization_code`,
    );
    const wxData: any = await res.json();
    if (!wxData.openid) throw new Error('微信授权失败');

    let user = await this.prisma.user.findUnique({ where: { wxOpenId: wxData.openid } });
    if (!user) {
      // New WeChat user - needs to bind to system account
      return { needsBinding: true };
    }

    // Check if this is a pure wx account (auto-created, username starts with wx_)
    // If so, allow re-binding to a real system account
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
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, username: true, realName: true, role: true, phone: true, avatar: true, department: true },
    });
  }

  async updateProfile(userId: string, data: { realName?: string; phone?: string; avatar?: string }) {
    return this.prisma.user.update({ where: { id: userId }, data });
  }

  async bindWxAccount(code: string, username: string, password: string) {
    const appId = process.env.WX_APPID;
    const secret = process.env.WX_SECRET;
    if (!appId || !secret) throw new Error('微信登录未配置');

    const res = await fetch(
      `https://api.weixin.qq.com/sns/jscode2session?appid=${appId}&secret=${secret}&js_code=${code}&grant_type=authorization_code`,
    );
    const wxData: any = await res.json();
    if (!wxData.openid) throw new Error('微信授权失败');

    // Find the system account
    const user = await this.prisma.user.findUnique({ where: { username } });
    if (!user || !user.isActive) throw new Error('用户名或密码错误');

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) throw new Error('用户名或密码错误');

    // 先清除旧记录的 wxOpenId（避免唯一约束冲突，例如之前 wx-login 自动创建的账号）
    await this.prisma.user.updateMany({
      where: { wxOpenId: wxData.openid },
      data: { wxOpenId: null },
    });

    // Bind: update wxOpenId
    await this.prisma.user.update({
      where: { id: user.id },
      data: { wxOpenId: wxData.openid },
    });

    return {
      token: this.generateToken(user.id, user.role),
      user: {
        id: user.id, username: user.username, realName: user.realName,
        role: user.role, avatar: user.avatar, phone: user.phone, department: user.department,
      },
    };
  }

}
