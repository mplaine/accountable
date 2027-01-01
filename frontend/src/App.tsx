import { useEffect, useRef, type ComponentType } from "react";
import { Navigate, Route, Routes, useLocation, useParams } from "react-router";
import { Sidebar } from "@/components/Sidebar";
import { NotFound } from "@/components/States";
import { Toaster } from "@/components/ui/sonner";
import { Contact } from "@/pages/Contact";
import { Contacts } from "@/pages/Contacts";
import { Dashboard } from "@/pages/Dashboard";
import { Deal } from "@/pages/Deal";
import { Deals } from "@/pages/Deals";
import { Organization } from "@/pages/Organization";
import { Organizations } from "@/pages/Organizations";
import { Pipeline } from "@/pages/Pipeline";

/** Read the number in the address. Each record gets a page of its own, so no text moves from one to the next. */
function Record({ list, Page }: { list: string; Page: ComponentType<{ id: number }> }) {
  const { id = "" } = useParams();
  return (
    <div className="pt-4">
      {/^[1-9]\d{0,14}$/.test(id) ? <Page key={id} id={Number(id)} /> : <NotFound list={list} />}
    </div>
  );
}

export function App() {
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);
  const shown = useRef(pathname);

  // A link in the old screen takes the focus away with it, so the focus goes to the new screen.
  useEffect(() => {
    if (shown.current !== pathname && document.activeElement === document.body)
      main.current?.focus();
    shown.current = pathname;
  }, [pathname]);

  return (
    <div className="grid grid-cols-[196px_minmax(0,1fr)]">
      <Sidebar />
      <main ref={main} tabIndex={-1} className="min-w-0 pr-4 pb-4 pl-1 outline-none">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/organizations" element={<Organizations />} />
          <Route
            path="/organizations/:id"
            element={<Record list="organizations" Page={Organization} />}
          />
          <Route path="/contacts" element={<Contacts />} />
          <Route path="/contacts/:id" element={<Record list="contacts" Page={Contact} />} />
          <Route path="/deals" element={<Deals />} />
          <Route path="/deals/:id" element={<Record list="deals" Page={Deal} />} />
          <Route path="/pipeline" element={<Pipeline />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Toaster />
    </div>
  );
}
