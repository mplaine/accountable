import { useState } from "react";
import { api, type Activity, type ActivityType } from "@/api";
import { Choice } from "@/components/Choice";
import { Field, FormDialog } from "@/components/Form";
import { Input, Textarea } from "@/components/ui/input";
import { FIRST_DAY, LAST_DAY, localInput, today } from "@/lib/format";

const TYPES: readonly ActivityType[] = ["Note", "Call", "Email"];

type Props = {
  record?: Activity;
  owner: { contact_id: number } | { deal_id: number };
  onClose: () => void;
};

export function ActivityForm({ record, owner, onClose }: Props) {
  const [start] = useState(() => localInput(record?.at ?? new Date().toISOString()));
  const [values, setValues] = useState({
    type: record?.type ?? "Note",
    description: record?.description ?? "",
    happened_at: start,
    follow_up_date: record?.follow_up_date ?? "",
  });
  const text = (name: "description" | "happened_at" | "follow_up_date") => ({
    value: values[name],
    onChange: (event: { target: { value: string } }) =>
      setValues({ ...values, [name]: event.target.value }),
  });

  function save() {
    const { happened_at, ...fields } = values;
    // If the salesperson does not change the time, the backend keeps the exact one.
    const changed =
      happened_at === start
        ? fields
        : { ...fields, happened_at: new Date(happened_at).toISOString() };
    return record
      ? api.change<void>("activities", record.id, changed)
      : api.add<void>("activities", { ...owner, ...changed });
  }

  return (
    <FormDialog title={record ? "Edit activity" : "Log activity"} onSave={save} onClose={onClose}>
      <Field name="type" label="Type">
        {(control) => (
          <Choice
            {...control}
            options={TYPES}
            value={values.type}
            onChange={(type) => setValues({ ...values, type })}
          />
        )}
      </Field>
      <Field
        name="description"
        label="Description"
        problem="Enter a description with at most 5,000 characters."
      >
        {(control) => <Textarea {...control} {...text("description")} required />}
      </Field>
      <div className="grid grid-cols-2 items-start gap-4">
        <Field
          name="happened_at"
          label="When"
          problem="Enter a full date and time that is not in the future."
        >
          {(control) => (
            <Input
              {...control}
              {...text("happened_at")}
              required
              type="datetime-local"
              min={`${FIRST_DAY}T00:00`}
              max={`${today()}T23:59`}
              className="mono"
            />
          )}
        </Field>
        <Field
          name="follow_up_date"
          label="Follow-up date"
          problem="Enter a full date, such as 1/15/2027."
        >
          {(control) => (
            <Input
              {...control}
              {...text("follow_up_date")}
              type="date"
              min={FIRST_DAY}
              max={LAST_DAY}
              className="mono"
            />
          )}
        </Field>
      </div>
    </FormDialog>
  );
}
