import {
  CallHandler,
  ExecutionContext,
  HttpException,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import type { Request } from 'express';
import { Observable, tap } from 'rxjs';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') {
      return next.handle();
    }

    const { method, originalUrl } = context
      .switchToHttp()
      .getRequest<Request>();
    const label = `${context.getClass().name}.${context.getHandler().name} ${method} ${originalUrl}`;
    const start = performance.now();
    const elapsed = (): string => `${Math.round(performance.now() - start)}ms`;

    return next.handle().pipe(
      tap({
        next: () => this.logger.log(`${label} ${elapsed()}`),
        error: (error: unknown) => {
          const status =
            error instanceof HttpException ? error.getStatus() : 500;
          const line = `${label} ${status} ${elapsed()}`;
          if (status >= 500) {
            this.logger.error(line);
          } else {
            this.logger.warn(line);
          }
        },
      }),
    );
  }
}
