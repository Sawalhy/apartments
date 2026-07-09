import { BadRequestException } from '@nestjs/common';
import { ValidationError } from 'class-validator';
import { ValidationErrorDetailDto } from './error-response.dto';

/**
 * Flattens class-validator's error tree (including nested DTOs and array
 * elements) into `{ field, messages }` pairs, e.g. `files.2.contentType`.
 */
export function flattenValidationErrors(
  errors: ValidationError[],
  parentPath = '',
): ValidationErrorDetailDto[] {
  return errors.flatMap((error) => {
    const path = parentPath
      ? `${parentPath}.${error.property}`
      : error.property;
    const ownDetail = error.constraints
      ? [{ field: path, messages: Object.values(error.constraints) }]
      : [];
    const childDetails = error.children?.length
      ? flattenValidationErrors(error.children, path)
      : [];
    return [...ownDetail, ...childDetails];
  });
}

/** exceptionFactory for the global ValidationPipe — produces the standard envelope shape. */
export function createValidationException(
  errors: ValidationError[],
): BadRequestException {
  return new BadRequestException({
    message: 'Request validation failed',
    details: flattenValidationErrors(errors),
  });
}
