import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { api, type Contact } from "@/api";
import { STATUSES } from "@/components/Badges";
import { Choice } from "@/components/Choice";
import { Field, FormDialog } from "@/components/Form";
import { RecordPicker } from "@/components/RecordPicker";
import { Input } from "@/components/ui/input";

type Props = { record?: Contact; onClose: () => void };

export function ContactForm({ record, onClose }: Props) {
  const organizations = useQuery({ queryKey: ["organizations"], queryFn: api.organizations });
  const [values, setValues] = useState({
    name: record?.name ?? "",
    email: record?.email ?? "",
    phone: record?.phone ?? "",
    job_title: record?.job_title ?? "",
    organization_id: record?.organization_id ?? null,
    status: record?.status ?? "Lead",
  });
  const text = (name: "name" | "email" | "phone" | "job_title") => ({
    value: values[name],
    onChange: (event: { target: { value: string } }) =>
      setValues({ ...values, [name]: event.target.value }),
  });

  return (
    <FormDialog
      title={record ? "Edit contact" : "Add contact"}
      onSave={() =>
        record ? api.change("contacts", record.id, values) : api.add("contacts", values)
      }
      onClose={onClose}
    >
      <Field name="name" label="Name" problem="Enter a name with at most 200 characters.">
        {(control) => <Input {...control} {...text("name")} required />}
      </Field>
      <div className="grid grid-cols-2 items-start gap-4">
        <Field name="status" label="Status">
          {(control) => (
            <Choice
              {...control}
              options={STATUSES}
              value={values.status}
              onChange={(status) => setValues({ ...values, status })}
            />
          )}
        </Field>
        <Field name="job_title" label="Job title" problem="Use at most 200 characters.">
          {(control) => <Input {...control} {...text("job_title")} />}
        </Field>
        <Field
          name="email"
          label="Email"
          problem="Enter an email address such as name@example.com."
        >
          {(control) => (
            <Input {...control} {...text("email")} pattern="\s*[^\s@]+@[^\s@]+\.[^\s@]+\s*" />
          )}
        </Field>
        <Field name="phone" label="Phone" problem="Use at most 200 characters.">
          {(control) => <Input {...control} {...text("phone")} />}
        </Field>
      </div>
      <Field name="organization_id" label="Organization">
        {(control) => (
          <RecordPicker
            {...control}
            label="Organization"
            none="No organization"
            options={organizations.data ?? []}
            value={values.organization_id}
            onChange={(organization_id) => setValues({ ...values, organization_id })}
          />
        )}
      </Field>
    </FormDialog>
  );
}
