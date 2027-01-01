import { card, carry, column, expect, test, type Locator, type Page } from "./helpers";

const LIMIT = 1000;

/** Do a step three times, and compare the slowest time with the limit of one second. */
async function measure(
  name: string,
  step: () => Promise<Locator>,
  before: () => Promise<unknown> = async () => {},
) {
  const times: number[] = [];
  for (let turn = 0; turn < 3; turn++) {
    await before();
    const start = performance.now();
    await (await step()).waitFor();
    times.push(Math.round(performance.now() - start));
  }
  console.log(`${name}: ${times.join(", ")} ms`);
  expect.soft(Math.max(...times), name).toBeLessThan(LIMIT);
}

/** Each address, and something that shows only when the records are on the screen. */
const sections = (page: Page): [string, Locator][] => [
  ["/", page.getByText("open deals")],
  ["/organizations", page.getByText("1,000 organizations")],
  ["/contacts", page.getByText("1,000 contacts")],
  ["/deals", page.getByText("1,000 deals")],
  ["/pipeline", page.getByRole("group", { name: "Deal 0001" })],
];

test("with 1,000 records of each kind, every screen opens within one second", async ({
  page,
  data,
  read,
}) => {
  data.fill();
  const address = async (kind: string, name: string) =>
    `/${kind}/${(await read(`/${kind}`)).find((one: { name: string }) => one.name === name).id}`;
  const records: [string, Locator][] = [
    [
      await address("organizations", "Organization 0500"),
      page.getByRole("link", { name: "Deal 0500" }),
    ],
    [await address("contacts", "Contact 0500"), page.getByText("Activity 0499")],
    [await address("deals", "Deal 0500"), page.getByText("Activity 0499")],
  ];
  for (const [address, ready] of [...sections(page), ...records]) {
    // The first visit makes the development server prepare the screen once.
    await page.goto(address);
    await ready.waitFor();
    await measure(`Open ${address}`, async () => {
      await page.goto(address);
      return ready;
    });
  }
  for (const [index, section] of [
    "Dashboard",
    "Organizations",
    "Contacts",
    "Deals",
    "Pipeline",
  ].entries())
    await measure(
      `Go to ${section}`,
      async () => {
        await page.getByRole("navigation").getByRole("link", { name: section }).click();
        return sections(page)[index][1];
      },
      () => page.goto(index === 1 ? "/contacts" : "/organizations"),
    );
});

test("with 1,000 records of each kind, every search finishes within one second", async ({
  page,
  data,
}) => {
  data.fill();
  for (const [address, word, result] of [
    ["/organizations", "0777", "1 organization"],
    ["/contacts", "CONTACT 0", "999 contacts"],
    ["/deals", "organization 077", "10 deals"],
  ]) {
    await page.goto(address);
    const search = page.getByRole("searchbox");
    await measure(
      `Search ${address}`,
      async () => {
        await search.fill(word);
        return page.getByText(result, { exact: true });
      },
      () => search.fill(""),
    );
  }
  await page.goto("/contacts");
  await measure(
    "Filter the contacts",
    async () => {
      await page.getByRole("button", { name: /^Customer/ }).click();
      return page.getByText("333 contacts", { exact: true });
    },
    () => page.getByRole("button", { name: /^All/ }).click(),
  );
  await page.goto("/deals");
  await page.getByRole("button", { name: "Add deal" }).click();
  await page.getByRole("button", { name: /^Main contact/ }).click();
  const picker = page.getByPlaceholder("Search", { exact: true });
  await measure(
    "Search for a main contact",
    async () => {
      await picker.fill("0777");
      return page.getByText("Contact 0777");
    },
    () => picker.fill(""),
  );
});

test("with all 1,000 cards in one column, the pipeline opens within one second", async ({
  page,
  data,
}) => {
  data.fill("one");
  await page.goto("/pipeline");
  await measure("Open the pipeline with one column", async () => {
    await page.goto("/pipeline");
    return page.getByRole("group", { name: "Deal 0001" });
  });
  let name = "";
  await measure(
    "Drop a card",
    async () => {
      await page.mouse.up();
      return card(column(page, "Won"), name);
    },
    async () => {
      name = (await column(page, "New").getByRole("group").first().getAttribute("aria-label"))!;
      await carry(page, name, "Won");
    },
  );
});
