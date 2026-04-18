import { Controller, Get } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { PrismaService } from './common/prisma.service';

@Controller('health')
@ApiExcludeController()
export class HealthController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async check() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: 'ok', timestamp: new Date().toISOString(), uptime: process.uptime() };
    } catch (e) {
      return { status: 'error', message: e.message };
    }
  }
}
