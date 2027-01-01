import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { api, type Deal, type SavedDeal, type Stage } from "@/api";
import { Choice } from "@/components/Choice";
import { Field, FormDialog } from "@/components/Form";
import { RecordPicker } from "@/components/RecordPicker";
import { Input } from "@/components/ui/input";
import { tellNewCustomer } from "@/components/ui/sonner";
import { isClosed, STAGES, stageOf } from "@/lib/deals";
import { FIRST_DAY, LAST_DAY, today } from "@/lib/format";

type Props = { record?: Deal; stage?: Stage; onClose: () => void };

/** The probability and the closed date that the deal takes in a stage. */
const usualValues = (stage: Stage, record?: Deal) =>
  stage === record?.stage
    ? { probability: String(record.probability), closed_date: record.closed_date ?? "" }
    : { probability: String(stageOf(stage).usual), closed_date: isClosed(stage) ? today() : "" };

const firstValues = (stage: Stage, record?: Deal) => ({
  name: record?.name ?? "",
  organization_id: record?.organization_id ?? null,
  contact_id: record?.contact_id ?? null,
  stage,
  value: record ? record.value.toLocaleString("en-US") : "",
  expected_close_date: record?.expected_close_date ?? "",
  ...usualValues(stage, record),
});

/** `stage` is the first stage of a new deal. */
export function DealForm({ record, stage = "New", onClose }: Props) {
  const organizations = useQuery({ queryKey: ["organizations"], queryFn: api.organizations });
  const contacts = useQuery({ queryKey: ["contacts"], queryFn: api.contacts });

  const [values, setValues] = useState(() => firstValues(record?.stage ?? stage, record));
  const text = (
    name: "name" | "value" | "probability" | "expected_close_date" | "closed_date",
  ) => ({
    value: values[name],
    onChange: (event: { target: { value: string } }) =>
      setValues({ ...values, [name]: event.target.value }),
  });
  const closed = isClosed(values.stage);

  async function save() {
    const fields = {
      ...values,
      value: values.value.replace(/[$,\s]/g, ""),
      probability: values.probability.replace(/[%\s]/g, ""),
    };
    const { new_customer } = record
      ? await api.change<SavedDeal>("deals", record.id, fields)
      : await api.add<SavedDeal>("deals", fields);
    tellNewCustomer(new_customer);
  }

  return (
    <FormDialog title={record ? "Edit deal" : "Add deal"} onSave={save} onClose={onClose}>
      <Field name="name" label="Name" problem="Enter a name with at most 200 characters.">
        {(control) => <Input {...control} {...text("name")} required />}
      </Field>
      <div className="grid grid-cols-2 items-start gap-4">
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
        <Field name="contact_id" label="Main contact">
          {(control) => (
            <RecordPicker
              {...control}
              label="Main contact"
              none="No main contact"
              options={(contacts.data ?? []).map(({ id, name, organization_name }) => ({
                id,
                name,
                detail: organization_name,
              }))}
              value={values.contact_id}
              onChange={(contact_id) => setValues({ ...values, contact_id })}
            />
          )}
        </Field>
        <Field name="stage" label="Stage">
          {(control) => (
            <Choice
              {...control}
              options={STAGES.map(({ name }) => name)}
              value={values.stage}
              onChange={(next) =>
                setValues({ ...values, stage: next, ...usualValues(next, record) })
              }
            />
          )}
        </Field>
        <Field name="value" label="Value ($)" problem="Enter whole dollars from 0 to 999,999,999.">
          {(control) => (
            <Input
              {...control}
              {...text("value")}
              required
              inputMode="numeric"
              className="mono"
              pattern="\s*\$?\s*(\d{1,9}|\d{1,3}(,\d{3}){1,2})\s*"
            />
          )}
        </Field>
        <Field
          name="probability"
          label="Probability (%)"
          problem="Enter a whole number from 0 to 100."
        >
          {(control) => (
            <Input
              {...control}
              {...text("probability")}
              required
              inputMode="numeric"
              className="mono"
              pattern="\s*(100|\d{1,2})\s*%?\s*"
              disabled={closed}
            />
          )}
        </Field>
        {closed ? (
          <Field
            key="closed"
            name="closed_date"
            label="Closed"
            problem="Enter a full date that is not in the future."
          >
            {(control) => (
              <Input
                {...control}
                {...text("closed_date")}
                required
                type="date"
                min={FIRST_DAY}
                max={today()}
                className="mono"
              />
            )}
          </Field>
        ) : (
          <Field
            key="expected"
            name="expected_close_date"
            label="Expected close"
            problem="Enter a full date, such as 1/15/2027."
          >
            {(control) => (
              <Input
                {...control}
                {...text("expected_close_date")}
                type="date"
                min={FIRST_DAY}
                max={LAST_DAY}
                className="mono"
              />
            )}
          </Field>
        )}
      </div>
    </FormDialog>
  );
}
