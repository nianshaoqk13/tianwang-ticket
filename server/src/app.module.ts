import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ScheduleModule } from '@nestjs/schedule';
import { PrismaService } from './common/prisma.service';
import { AuthModule } from './auth/auth.module';
import { TicketsModule } from './tickets/tickets.module';
import { DevicesModule } from './devices/devices.module';
import { UsersModule } from './users/users.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { UploadModule } from './upload.module';
import { DeviceCategoriesModule } from './device-categories/device-categories.module';
import { ReportsModule } from './reports/reports.module';
import { InventoryModule } from './inventory/inventory.module';
import { ExpenseModule } from './expense/expense.module';
import { SolutionsModule } from './solutions/solutions.module';
import { PermissionsController } from './permissions.controller';
import { EventsGateway } from './common/events.gateway';
import { TilesController } from './tiles.controller';
import { HealthController } from './health.controller';
import { LogsController } from './logs.controller';
import { LocationController } from './location.controller';
import { AuthRateLimitMiddleware } from './common/rate-limit.middleware';
import { AuthController } from './auth/auth.controller';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'default-secret',
      signOptions: { expiresIn: process.env.JWT_EXPIRES_IN || '7d' },
    }),
    AuthModule,
    TicketsModule,
    DevicesModule,
    DeviceCategoriesModule,
    UsersModule,
    DashboardModule,
    UploadModule,
    ReportsModule,
    InventoryModule,
    ExpenseModule,
    SolutionsModule,
  ],
  controllers: [TilesController, HealthController, LogsController, PermissionsController, LocationController],
  providers: [PrismaService, EventsGateway],
  exports: [PrismaService, EventsGateway],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(AuthRateLimitMiddleware)
      .forRoutes(AuthController);
  }
}
