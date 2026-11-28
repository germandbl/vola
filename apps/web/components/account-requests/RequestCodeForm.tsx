"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { lookUpRequestStatus } from "@/lib/account-request-actions";
import { INITIAL_FORM_STATE } from "@/lib/form-state";

interface RequestCodeFormProps {
  notFoundCode?: string;
}

export function RequestCodeForm({ notFoundCode }: RequestCodeFormProps) {
  const [state, formAction, isPending] = useActionState(lookUpRequestStatus, INITIAL_FORM_STATE);
  const notFoundError = notFoundCode && "No encontramos una solicitud con ese código. Revisalo y probá de nuevo.";
  const error = state.fieldErrors.code ?? (state.values.code ? undefined : notFoundError);

  return (
    <form action={formAction} noValidate>
      <FieldGroup>
        <Field data-invalid={Boolean(error)}>
          <FieldLabel htmlFor="code">Código de tu solicitud</FieldLabel>
          <Input
            id="code"
            name="code"
            autoComplete="off"
            autoCapitalize="characters"
            autoFocus
            placeholder="Ej. K7M2-P9QX"
            defaultValue={state.values.code ?? notFoundCode}
            className="text-lg font-semibold tracking-wide uppercase"
            aria-invalid={Boolean(error)}
          />
          <FieldError>{error}</FieldError>
        </Field>
        <Button type="submit" disabled={isPending} className="w-full sm:w-auto sm:self-start">
          {isPending && <Spinner data-icon="inline-start" />}
          {isPending ? "Buscando…" : "Ver estado"}
        </Button>
      </FieldGroup>
    </form>
  );
}
