import { Field, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Select no admite un valor vacío: "Todos" se representa con este valor y en la URL se omite.
const ALL_OPTIONS_VALUE = "todos";

export interface SelectFilterConfig {
  name: string;
  label: string;
  allLabel: string;
  options: { value: string; label: string }[];
}

interface SelectFilterProps {
  filter: SelectFilterConfig;
  value: string | undefined;
  onChange: (name: string, value: string | undefined) => void;
}

export function SelectFilter({ filter, value, onChange }: SelectFilterProps) {
  function selectValue(selected: string) {
    onChange(filter.name, selected === ALL_OPTIONS_VALUE ? undefined : selected);
  }

  return (
    <Field className="w-full sm:w-52">
      <FieldLabel htmlFor={`filter-${filter.name}`}>{filter.label}</FieldLabel>
      <Select value={value ?? ALL_OPTIONS_VALUE} onValueChange={selectValue}>
        <SelectTrigger id={`filter-${filter.name}`} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_OPTIONS_VALUE}>{filter.allLabel}</SelectItem>
          {filter.options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}
