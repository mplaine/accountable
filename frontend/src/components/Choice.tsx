import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Props<T extends string> = {
  id: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  "aria-invalid": boolean;
  "aria-describedby"?: string;
};

/** A short list of fixed values, such as the stages. */
export function Choice<T extends string>({ id, options, value, onChange, ...control }: Props<T>) {
  return (
    <Select value={value} onValueChange={(next) => onChange(next as T)}>
      <SelectTrigger
        id={id}
        aria-invalid={control["aria-invalid"]}
        aria-describedby={control["aria-describedby"]}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option} value={option}>
            {option}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
