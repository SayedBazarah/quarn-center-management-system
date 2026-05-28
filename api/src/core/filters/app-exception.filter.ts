import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response, Request } from 'express';
import { AppException } from '../errors/app.exception';

/**
 * Global error boundary. Normalizes every thrown value into the
 * `{ error: { code, message, details? } }` envelope and maps common Mongoose /
 * Mongo failures (duplicate key, validation, cast) to typed codes.
 */
@Catch()
export class AppExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(AppExceptionFilter.name);

  catch(exception: any, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const requestId = (request as any).id ?? request.headers['x-request-id'];

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let body: any = {
      error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' },
    };

    if (exception instanceof AppException) {
      status = exception.getStatus();
      body = exception.getResponse();
    } else if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse() as any;
      body = {
        error: {
          code: res?.code || res?.error || 'HTTP_ERROR',
          message: Array.isArray(res?.message)
            ? res.message.join(', ')
            : res?.message || exception.message,
          ...(res?.details && { details: res.details }),
        },
      };
    } else if (exception?.name === 'MongoServerError' && exception?.code === 11000) {
      status = HttpStatus.CONFLICT;
      body = {
        error: {
          code: 'DUPLICATE_KEY',
          message: 'A resource with these unique fields already exists',
          details: { keys: Object.keys(exception.keyValue ?? {}) },
        },
      };
    } else if (exception?.name === 'ValidationError' || exception?.name === 'CastError') {
      status = HttpStatus.BAD_REQUEST;
      body = { error: { code: 'VALIDATION_ERROR', message: exception.message } };
    }

    if (process.env.NODE_ENV === 'development') {
      body.error.stack = exception?.stack;
    }

    this.logger.error(
      `[${requestId}] ${request.method} ${request.url} -> ${status} - ${exception?.message}`,
      status >= 500 ? exception?.stack : undefined,
    );

    response.status(status).json(body);
  }
}
