import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { expect, vi } from "vitest";
import { App } from "@/App";

/** What the backend answers: a value, a function of the request body, or an error status. */
type Answer = object | ((body: unknown) => object | undefined);
type Request = { method: string; path: string; body: unknown };

/** An answer with this status. `content` has the message, and the message of each wrong field. */
export class Failure {
  constructor(
    readonly status: number,
    readonly content: object,
  ) {}
}

/**
 * Open the whole app at an address, in front of a backend that gives these answers.
 * The key of an answer is its method and path, such as "GET /deals". An answer can change during a test.
 */
export function openApp(address: string, answers: Record<string, Answer>) {
  const requests: Request[] = [];
  vi.spyOn(globalThis, "fetch").mockImplementation(async (url, options) => {
    const method = options?.method ?? "GET";
    const path = String(url).replace(/^\/api/, "");
    const body = options?.body ? JSON.parse(String(options.body)) : undefined;
    requests.push({ method, path, body });
    const answer = answers[`${method} ${path}`];
    if (!answer) throw new Error(`The test has no answer for ${method} ${path}`);
    const content = typeof answer === "function" ? answer(body) : answer;
    if (content instanceof Failure)
      return Response.json(content.content, { status: content.status });
    return content ? Response.json(content) : new Response(null, { status: 204 });
  });
  const local = { networkMode: "always", retry: false } as const;
  const client = new QueryClient({ defaultOptions: { queries: local, mutations: local } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[address]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return {
    user: userEvent.setup(),
    /** The bodies of the changes that the app sent, such as sent("POST", "/deals"). */
    sent: (method: string, path: string) =>
      requests.filter((one) => one.method === method && one.path === path).map((one) => one.body),
  };
}

/** Check the one body that the app sent to this path. */
export function expectSent(bodies: unknown[], fields: object) {
  expect(bodies).toHaveLength(1);
  expect(bodies[0]).toMatchObject(fields);
}
