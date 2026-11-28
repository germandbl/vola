"use client";

import { merchantAccountRequestFormSchema, type Country } from "@vola/shared";
import { useActionState } from "react";
import { FormErrorAlert } from "@/components/FormErrorAlert";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useAccountRequestValidation } from "@/hooks/use-account-request-validation";
import { submitMerchantRequest } from "@/lib/account-request-actions";
import { INITIAL_FORM_STATE } from "@/lib/form-state";
import { ApplicantFields } from "./ApplicantFields";
import { SubmitRequestButton } from "./SubmitRequestButton";

interface MerchantRequestFormProps {
  countries: Country[];
}

export function MerchantRequestForm({ countries }: MerchantRequestFormProps) {
  const [state, formAction, isPending] = useActionState(submitMerchantRequest, INITIAL_FORM_STATE);
  const { clientErrors, validateBeforeSubmit } = useAccountRequestValidation(merchantAccountRequestFormSchema, false);
  const errors = { ...state.fieldErrors, ...clientErrors };

  return (
    <form action={formAction} onSubmit={validateBeforeSubmit} noValidate>
      <FieldGroup>
        {state.formError && <FormErrorAlert message={state.formError} />}
        <Field data-invalid={Boolean(errors.businessName)}>
          <FieldLabel htmlFor="businessName">Nombre del comercio</FieldLabel>
          <Input
            id="businessName"
            name="businessName"
            autoComplete="organization"
            placeholder="Ej. Baleadas Doña Mary"
            defaultValue={state.values.businessName}
            aria-invalid={Boolean(errors.businessName)}
          />
          <FieldError>{errors.businessName}</FieldError>
        </Field>
        <ApplicantFields countries={countries} values={state.values} errors={errors} nameLabel="Tu nombre" />
        <SubmitRequestButton isPending={isPending} />
      </FieldGroup>
    </form>
  );
}
