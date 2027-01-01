const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const shortDollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
});

export const money = (value: number) => dollars.format(value);
export const shortMoney = (value: number) => shortDollars.format(value);

// A date such as 2027-01-05 becomes noon of that local day, so no time zone can move it.
const noon = (date: string) => new Date(`${date}T12:00`);

export const day = (date: string) =>
  noon(date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

/** The short name of a month such as 2027-01. */
export const month = (key: string) =>
  noon(`${key}-15`).toLocaleDateString("en-US", { month: "short" });

/** A UTC time as a local date and time. */
export const clock = (time: string) =>
  new Date(time)
    .toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    })
    .replace(/\s/g, " ");

const two = (number: number) => String(number).padStart(2, "0");

/** The local date of the computer, as 2027-01-05. */
export const today = (now = new Date()) =>
  `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;

/** A UTC time as the value of a date and time field. */
export function localInput(time: string) {
  const local = new Date(time);
  return `${today(local)}T${two(local.getHours())}:${two(local.getMinutes())}`;
}

// A day outside these years is a typing mistake. Chrome reads 1/15/27 as the year 27.
export const FIRST_DAY = "2000-01-01";
export const LAST_DAY = "2100-12-31";
