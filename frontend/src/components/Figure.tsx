import type { ReactNode } from "react";

/** One figure at the top of a screen. Put it in a `dl`. */
export function Figure({
  label,
  children,
  note,
}: {
  label: string;
  children: ReactNode;
  note?: ReactNode;
}) {
  return (
    <div>
      <dt className="font-medium whitespace-nowrap">{label}</dt>
      <dd className="mono text-2xl leading-[1.3] font-medium tracking-[-0.04em] min-[1400px]:text-[27px]">
        {children}
      </dd>
      {note && (
        <dd>
          <small className="text-[13px] whitespace-nowrap text-quiet">{note}</small>
        </dd>
      )}
    </div>
  );
}
