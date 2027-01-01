import { useState } from "react";
import { api, type Organization } from "@/api";
import { Field, FormDialog } from "@/components/Form";
import { Input, Textarea } from "@/components/ui/input";

type Props = { record?: Organization; onClose: () => void };

export function OrganizationForm({ record, onClose }: Props) {
  const [values, setValues] = useState({
    name: record?.name ?? "",
    website: record?.website ?? "",
    industry: record?.industry ?? "",
    notes: record?.notes ?? "",
  });
  const text = (name: keyof typeof values) => ({
    value: values[name],
    onChange: (event: { target: { value: string } }) =>
      setValues({ ...values, [name]: event.target.value }),
  });

  return (
    <FormDialog
      title={record ? "Edit organization" : "Add organization"}
      onSave={() =>
        record ? api.change("organizations", record.id, values) : api.add("organizations", values)
      }
      onClose={onClose}
    >
      <Field name="name" label="Name" problem="Enter a name with at most 200 characters.">
        {(control) => <Input {...control} {...text("name")} required />}
      </Field>
      <Field
        name="website"
        label="Website"
        problem="Enter a web address such as example.com, with at most 200 characters."
      >
        {(control) => (
          <Input
            {...control}
            {...text("website")}
            pattern="\s*((?i:https?):\/\/)?[^\s@\/?#:.]+(\.[^\s@\/?#:.]+)+([:\/?#]\S*)?\s*"
          />
        )}
      </Field>
      <Field name="industry" label="Industry" problem="Use at most 200 characters.">
        {(control) => <Input {...control} {...text("industry")} />}
      </Field>
      <Field name="notes" label="Notes" problem="Use at most 5,000 characters.">
        {(control) => <Textarea {...control} {...text("notes")} />}
      </Field>
    </FormDialog>
  );
}
