import type { Country } from "@vola/shared";
import { PasswordInput } from "@/components/PasswordInput";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { FieldErrors } from "@/lib/form-state";

interface ApplicantFieldsProps {
  countries: Country[];
  values: Record<string, string>;
  errors: FieldErrors;
  nameLabel: string;
}

export function ApplicantFields({ countries, values, errors, nameLabel }: ApplicantFieldsProps) {
  return (
    <>
      <Field data-invalid={Boolean(errors.name)}>
        <FieldLabel htmlFor="name">{nameLabel}</FieldLabel>
        <Input
          id="name"
          name="name"
          autoComplete="name"
          placeholder="Ej. Luis Martínez"
          defaultValue={values.name}
          aria-invalid={Boolean(errors.name)}
        />
        <FieldError>{errors.name}</FieldError>
      </Field>
      <div className="grid gap-7 sm:grid-cols-2">
        <Field data-invalid={Boolean(errors.email)}>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="Ej. luis.martinez@gmail.com"
            defaultValue={values.email}
            aria-invalid={Boolean(errors.email)}
          />
          <FieldError>{errors.email}</FieldError>
        </Field>
        <Field data-invalid={Boolean(errors.phoneNumber)}>
          <FieldLabel htmlFor="phoneNumber">Teléfono</FieldLabel>
          <Input
            id="phoneNumber"
            name="phoneNumber"
            type="tel"
            autoComplete="tel"
            placeholder="Ej. +504 9999 8888"
            defaultValue={values.phoneNumber}
            aria-invalid={Boolean(errors.phoneNumber)}
          />
          <FieldError>{errors.phoneNumber}</FieldError>
        </Field>
      </div>
      <Field data-invalid={Boolean(errors.countryId)}>
        <FieldLabel htmlFor="countryId">País</FieldLabel>
        <Select name="countryId" defaultValue={values.countryId}>
          <SelectTrigger id="countryId" className="w-full" aria-invalid={Boolean(errors.countryId)}>
            <SelectValue placeholder="Elegí tu país" />
          </SelectTrigger>
          <SelectContent>
            {countries.map((country) => (
              <SelectItem key={country.id} value={country.id.toString()}>
                {country.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldError>{errors.countryId}</FieldError>
      </Field>
      <Field data-invalid={Boolean(errors.password)}>
        <FieldLabel htmlFor="password">Contraseña</FieldLabel>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="new-password"
          placeholder="Al menos 8 caracteres"
          aria-invalid={Boolean(errors.password)}
        />
        <FieldDescription>Con esta vas a entrar cuando aprobemos tu cuenta.</FieldDescription>
        <FieldError>{errors.password}</FieldError>
      </Field>
    </>
  );
}
