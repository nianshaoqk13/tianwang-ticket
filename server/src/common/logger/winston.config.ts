import * as winston from 'winston';
import 'winston-daily-rotate-file';
import * as path from 'path';

export function createWinstonLogger() {
  const logDir = path.join(__dirname, '..', '..', 'logs');

  const dailyRotateFile = new winston.transports.DailyRotateFile({
    filename: path.join(logDir, 'app-%DATE%.log'),
    datePattern: 'YYYY-MM-DD',
    zippedArchive: true,
    maxSize: '20m',
    maxFiles: '30d',
    level: process.env.LOG_LEVEL || 'info',
  });

  const errorFile = new winston.transports.DailyRotateFile({
    filename: path.join(logDir, 'error-%DATE%.log'),
    datePattern: 'YYYY-MM-DD',
    zippedArchive: true,
    maxSize: '20m',
    maxFiles: '90d',
    level: 'error',
  });

  return {
    transports: [
      new winston.transports.Console({
        format: winston.format.combine(
          winston.format.colorize(),
          winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
          winston.format.printf(({ timestamp, level, message, context }) => {
            return `[${timestamp}] [${context || 'App'}] ${level}: ${message}`;
          }),
        ),
      }),
      dailyRotateFile,
      errorFile,
    ],
    format: winston.format.combine(
      winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
      winston.format.json(),
    ),
  };
}
