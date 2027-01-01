import { afterEach, describe, expect, it } from "vitest";
import { clock, day, localInput, money, month, shortMoney, today } from "./format";

const zone = process.env.TZ;
afterEach(() => {
  process.env.TZ = zone;
});

describe("money", () => {
  it("has a dollar sign and commas", () => {
    expect(money(12500)).toBe("$12,500");
    expect(money(0)).toBe("$0");
    expect(money(999999999)).toBe("$999,999,999");
  });

  it("is short in a chart", () => {
    expect(shortMoney(12500)).toBe("$12.5K");
    expect(shortMoney(1200000)).toBe("$1.2M");
    expect(shortMoney(29000)).toBe("$29K");
    expect(shortMoney(950)).toBe("$950");
    expect(shortMoney(0)).toBe("$0");
  });
});

describe("dates", () => {
  it.each(["America/Los_Angeles", "Asia/Tokyo"])("stay the same in %s", (name) => {
    process.env.TZ = name;
    expect(day("2027-01-05")).toBe("Jan 5, 2027");
    expect(month("2027-01")).toBe("Jan");
  });

  it("use the local day of the computer as today", () => {
    process.env.TZ = "America/Los_Angeles";
    expect(today(new Date("2027-01-15T05:00:00Z"))).toBe("2027-01-14");
    process.env.TZ = "Asia/Tokyo";
    expect(today(new Date("2027-01-14T20:00:00Z"))).toBe("2027-01-15");
  });
});

describe("times", () => {
  it("show in the time zone of the computer", () => {
    process.env.TZ = "America/Los_Angeles";
    expect(clock("2027-01-14T17:40:00Z")).toBe("Jan 14, 2027, 9:40 AM");
    expect(localInput("2027-01-14T17:40:31Z")).toBe("2027-01-14T09:40");
  });
});
