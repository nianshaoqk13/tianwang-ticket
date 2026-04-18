import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/exception.filter';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { WinstonModule } from 'nest-winston';
import { createWinstonLogger } from './common/logger/winston.config';
import * as fs from 'fs';
import * as path from 'path';

async function bootstrap() {
  const httpsOptions = loadHttpsOptions();
  const logger = createWinstonLogger();

  const app = await NestFactory.create(AppModule, {
    httpsOptions: httpsOptions || undefined,
    logger: WinstonModule.createLogger(logger),
  });

  // 全局异常过滤器
  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(new TransformInterceptor());

  // 安全头
  app.use(helmet());

  // CORS
  app.enableCors({
    origin: [
      'https://yxtx.setbug.cn',
      'http://localhost:8080',
      'http://localhost:5173',
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
  });

  // 全局验证管道
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  // API 前缀
  app.setGlobalPrefix('api');

  // Swagger 文档
  const config = new DocumentBuilder()
    .setTitle('天网维护工单系统 API')
    .setDescription('天网视频监控设备维护工单管理平台')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  // HTTP 端口
  const httpPort = process.env.PORT || 3000;
  await app.listen(httpPort);
  Logger.log(`🚀 HTTP 服务启动: http://localhost:${httpPort}`, 'Bootstrap');

  // HTTPS 端口（如果证书存在）
  if (httpsOptions) {
    const httpsPort = process.env.HTTPS_PORT || 3443;
    const httpsApp = await NestFactory.create(AppModule, {
      httpsOptions,
      logger: WinstonModule.createLogger(logger),
    });
    httpsApp.use(helmet());
    httpsApp.enableCors({ origin: true, credentials: true });
    httpsApp.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    httpsApp.setGlobalPrefix('api');
    await httpsApp.listen(httpsPort);
    Logger.log(`🔒 HTTPS 服务启动: https://localhost:${httpsPort}`, 'Bootstrap');
  }

  Logger.log(`📚 API 文档: http://localhost:${httpPort}/api/docs`, 'Bootstrap');
}

function loadHttpsOptions() {
  try {
    const certDir = path.join(__dirname, '..', 'certs');
    const keyPath = path.join(certDir, 'server.key');
    const certPath = path.join(certDir, 'server.crt');
    if (fs.existsSync(keyPath) && fs.existsSync(certPath)) {
      return {
        key: fs.readFileSync(keyPath),
        cert: fs.readFileSync(certPath),
      };
    }
  } catch {
    // 无证书则只启动 HTTP
  }
  return null;
}

bootstrap();
