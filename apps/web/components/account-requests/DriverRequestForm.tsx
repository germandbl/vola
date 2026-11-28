"use client";

import { REQUIRED_DRIVER_DOCUMENTS, driverAccountRequestFormSchema, type Country } from "@vola/shared";
import { useActionState } from "react";
import { FormErrorAlert } from "@/components/FormErrorAlert";
import { FieldGroup, FieldLegend, FieldSet } from "@/components/ui/field";
import { useAccountRequestValidation } from "@/hooks/use-account-request-validation";
import { submitDriverRequest } from "@/lib/account-request-actions";
import { INITIAL_FORM_STATE } from "@/lib/form-state";
import { ApplicantFields } from "./ApplicantFields";
import { DocumentField } from "./DocumentField";
import { SubmitRequestButton } from "./SubmitRequestButton";

interface DriverRequestFormProps {
  countries: Country[];
}

export function DriverRequestForm({ countries }: DriverRequestFormProps) {
  const [state, formAction, isPending] = useActionState(submitDriverRequest, INITIAL_FORM_STATE);
  const { clientErrors, validateBeforeSubmit } = useAccountRequestValidation(driverAccountRequestFormSchema, true);
  const errors = { ...state.fieldErrors, ...clientErrors };

  return (
    <form action={formAction} onSubmit={validateBeforeSubmit} noValidate>
      <FieldGroup>
        {state.formError && <FormErrorAlert message={state.formError} />}
        <ApplicantFields countries={countries} values={state.values} errors={errors} nameLabel="Nombre completo" />
        <FieldSet>
          <FieldLegend>Documentos</FieldLegend>
          {REQUIRED_DRIVER_DOCUMENTS.map((kind) => (
            <DocumentField key={kind} kind={kind} error={errors[kind]} />
          ))}
        </FieldSet>
        <SubmitRequestButton isPending={isPending} />
      </FieldGroup>
    </form>
  );
}
