import type { Country } from "@vola/shared";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface DriverCountryFieldProps {
  countries: Country[];
  countryId: number | undefined;
  error: string | undefined;
  onSelect: (countryId: string) => void;
}

export function DriverCountryField({ countries, countryId, error, onSelect }: DriverCountryFieldProps) {
  return (
    <Field data-invalid={Boolean(error)} className="md:max-w-md">
      <FieldLabel htmlFor="countryId">País donde trabaja</FieldLabel>
      <Select value={countryId?.toString()} onValueChange={onSelect}>
        <SelectTrigger id="countryId" className="w-full" aria-invalid={Boolean(error)}>
          <SelectValue placeholder="Elegí un país" />
        </SelectTrigger>
        <SelectContent>
          {countries.map((country) => (
            <SelectItem key={country.id} value={country.id.toString()}>
              {country.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <FieldDescription>Volá! opera en varios países; cada motorista trabaja en uno.</FieldDescription>
      <FieldError>{error}</FieldError>
    </Field>
  );
}
