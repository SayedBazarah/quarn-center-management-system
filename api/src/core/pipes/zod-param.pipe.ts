import { PipeTransform, Injectable, ArgumentMetadata } from '@nestjs/common';
import { ZodSchema } from 'zod';
import { ValidationException } from '../errors/app.exception';

/** Validates route params against a Zod schema (e.g. ObjectId checks). */
@Injectable()
export class ZodParamPipe implements PipeTransform {
  constructor(private readonly schema: ZodSchema) {}

  transform(value: unknown, metadata: ArgumentMetadata) {
    if (metadata.type !== 'param') return value;

    const result = this.schema.safeParse(value);
    if (result.success) return result.data;

    throw new ValidationException('Invalid URL parameters', {
      errors: result.error.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
    });
  }
}
