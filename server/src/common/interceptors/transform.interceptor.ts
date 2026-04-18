import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface Response<T> {
  code: number;
  data: T;
  message?: string;
  timestamp: string;
}

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, Response<T>> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<Response<T>> {
    return next.handle().pipe(
      map((data) => {
        // If response already has code/data structure, pass through
        if (data && typeof data === 'object' && 'code' in data) {
          return {
            ...data,
            timestamp: data.timestamp || new Date().toISOString(),
          };
        }
        return {
          code: 0,
          data,
          timestamp: new Date().toISOString(),
        };
      }),
    );
  }
}
