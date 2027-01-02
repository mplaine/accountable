import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { App } from "./App";
import "./index.css";
import { showMode, storedMode } from "./lib/mode";

// The backend is on this computer, so a request never waits for the internet, and a failure shows at once.
const local = { networkMode: "always", retry: false } as const;
const client = new QueryClient({ defaultOptions: { queries: local, mutations: local } });

showMode(storedMode());

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={client}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
