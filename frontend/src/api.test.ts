import { expect, it, vi } from "vitest";
import { api, NO_ANSWER } from "@/api";
import { organization } from "@/test/records";

/** Put a backend in place that gives this answer to every request. */
const answerWith = (answer: Response) => vi.spyOn(globalThis, "fetch").mockResolvedValue(answer);

it("reads records without a body", async () => {
  const fetch = answerWith(Response.json([organization()]));

  await expect(api.organizations()).resolves.toEqual([organization()]);

  const [address, options] = fetch.mock.calls[0];
  expect(address).toBe("/api/organizations");
  expect(options).toEqual({ method: "GET" });
});

it("sends a change as JSON, because the backend accepts nothing else", async () => {
  const fetch = answerWith(Response.json({ deal: {}, new_customer: null }));

  await api.move(7, "Won", 3);

  const [address, options] = fetch.mock.calls[0];
  expect(address).toBe("/api/deals/7/move");
  expect(options).toEqual({
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: '{"stage":"Won","above":3}',
  });
});

it("accepts an answer with no content after a delete", async () => {
  answerWith(new Response(null, { status: 204 }));

  await expect(api.remove("deals", 7)).resolves.toBeUndefined();
});

it("passes on the message of the backend, and the message of each wrong field", async () => {
  const content = { message: "Nothing was saved.", fields: { name: "Enter a name." } };
  answerWith(Response.json(content, { status: 422 }));

  await expect(api.add("deals", {})).rejects.toMatchObject({ status: 422, ...content });
});

it("says that Accountable does not answer when the request fails", async () => {
  vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));

  await expect(api.deals()).rejects.toMatchObject({ status: 0, message: NO_ANSWER });
});

it("says that Accountable does not answer when something else answers", async () => {
  answerWith(new Response("<!doctype html>", { status: 502 }));
  await expect(api.deals()).rejects.toMatchObject({ message: NO_ANSWER });

  answerWith(Response.json({}, { status: 500 }));
  await expect(api.deals()).rejects.toMatchObject({ status: 500, message: NO_ANSWER });
});
