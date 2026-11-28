import { BadRequestException } from '@nestjs/common';

// Mismo formato que ZodValidationPipe, para que la pantalla muestre el error debajo del campo.
export function createFieldValidationException(
  field: string,
  message: string,
): BadRequestException {
  return new BadRequestException({
    message: 'Request body is invalid',
    issues: [{ path: [field], message }],
  });
}

// Para validaciones del servidor que encuentran varios campos con error a la vez.
export function createFieldErrorsException(
  fieldErrors: Record<string, string>,
): BadRequestException {
  const issues = Object.entries(fieldErrors).map(([field, message]) => ({
    path: [field],
    message,
  }));
  return new BadRequestException({ message: 'Request body is invalid', issues });
}
