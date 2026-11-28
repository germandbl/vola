import { REQUIRED_DRIVER_DOCUMENTS, findDocumentError } from "@vola/shared";
import { useState, type FormEvent } from "react";
import type { ZodType } from "zod";
import { toFieldErrors, type FieldErrors } from "@/lib/form-state";

function findDocumentErrors(formData: FormData): FieldErrors {
  const fieldErrors: FieldErrors = {};
  for (const kind of REQUIRED_DRIVER_DOCUMENTS) {
    const value = formData.get(kind);
    const file = value instanceof File && value.size > 0 ? value : null;
    const error = findDocumentError(file && { sizeBytes: file.size, contentType: file.type });
    if (error) fieldErrors[kind] = error;
  }
  return fieldErrors;
}

// Valida antes de enviar para no subir documentos que el servidor va a rechazar.
export function useAccountRequestValidation(schema: ZodType, hasDocuments: boolean) {
  const [clientErrors, setClientErrors] = useState<FieldErrors>({});

  function validateBeforeSubmit(event: FormEvent<HTMLFormElement>) {
    const formData = new FormData(event.currentTarget);
    const result = schema.safeParse(Object.fromEntries(formData));
    const fieldErrors = {
      ...(result.success ? {} : toFieldErrors(result.error.issues)),
      ...(hasDocuments ? findDocumentErrors(formData) : {}),
    };
    setClientErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) event.preventDefault();
  }

  return { clientErrors, validateBeforeSubmit };
}
