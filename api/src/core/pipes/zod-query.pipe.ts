import { PipeTransform, Injectable, ArgumentMetadata } from '@nestjs/common';
import { ZodSchema } from 'zod';
import { ValidationException } from '../errors/app.exception';

/** Validates (and coerces) query parameters against a Zod schema. */
@Injectable()
export class ZodQueryPipe implements PipeTransform {
  constructor(private readonly schema: ZodSchema) {}

  transform(value: unknown, metadata: ArgumentMetadata) {
    if (metadata.type !== 'query') return value;

    const result = this.schema.safeParse(value);
    if (result.success) return result.data;

    throw new ValidationException('Invalid query parameters', {
      errors: result.error.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
    });
  }
}
