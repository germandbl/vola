import { ALLOWED_DOCUMENT_CONTENT_TYPES, DRIVER_DOCUMENT_LABEL, MAX_DOCUMENT_SIZE_MEGABYTES, type DriverDocumentKind } from "@vola/shared";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

interface DocumentFieldProps {
  kind: DriverDocumentKind;
  error?: string;
}

export function DocumentField({ kind, error }: DocumentFieldProps) {
  return (
    <Field data-invalid={Boolean(error)}>
      <FieldLabel htmlFor={kind}>{DRIVER_DOCUMENT_LABEL[kind]}</FieldLabel>
      <Input
        id={kind}
        name={kind}
        type="file"
        accept={ALLOWED_DOCUMENT_CONTENT_TYPES.join(",")}
        aria-invalid={Boolean(error)}
      />
      <FieldDescription>Foto JPG o PNG, o un PDF de hasta {MAX_DOCUMENT_SIZE_MEGABYTES} MB.</FieldDescription>
      <FieldError>{error}</FieldError>
    </Field>
  );
}
