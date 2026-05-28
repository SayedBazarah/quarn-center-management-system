import { HttpException, HttpStatus } from '@nestjs/common';

export interface ErrorDetails {
  [key: string]: unknown;
}

/**
 * Base application error. Serializes to a consistent envelope:
 * `{ error: { code, message, details? } }`. The global filter relies on this
 * shape; throw subclasses from services rather than raw Nest exceptions.
 */
export class AppException extends HttpException {
  constructor(
    public readonly code: string,
    message: string,
    statusCode: HttpStatus,
    public readonly details?: ErrorDetails,
  ) {
    super({ error: { code, message, ...(details && { details }) } }, statusCode);
  }
}

export class ValidationException extends AppException {
  constructor(message = 'Validation failed', details?: ErrorDetails) {
    super('VALIDATION_ERROR', message, HttpStatus.BAD_REQUEST, details);
  }
}

export class BadRequestException extends AppException {
  constructor(message = 'Bad request', details?: ErrorDetails) {
    super('BAD_REQUEST', message, HttpStatus.BAD_REQUEST, details);
  }
}

export class UnauthorizedException extends AppException {
  constructor(message = 'Unauthorized', code = 'UNAUTHORIZED', details?: ErrorDetails) {
    super(code, message, HttpStatus.UNAUTHORIZED, details);
  }
}

export class ForbiddenException extends AppException {
  constructor(message = 'Forbidden', details?: ErrorDetails) {
    super('FORBIDDEN', message, HttpStatus.FORBIDDEN, details);
  }
}

export class NotFoundException extends AppException {
  constructor(message = 'Resource not found', details?: ErrorDetails) {
    super('NOT_FOUND', message, HttpStatus.NOT_FOUND, details);
  }
}

export class ConflictException extends AppException {
  constructor(message = 'Conflict', details?: ErrorDetails) {
    super('CONFLICT', message, HttpStatus.CONFLICT, details);
  }
}
