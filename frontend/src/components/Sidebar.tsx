import { Building2, ContactRound, Handshake, LayoutDashboard, SquareKanban } from "lucide-react";
import { NavLink } from "react-router";

const sections = [
  { name: "Dashboard", to: "/", icon: LayoutDashboard },
  { name: "Organizations", to: "/organizations", icon: Building2 },
  { name: "Contacts", to: "/contacts", icon: ContactRound },
  { name: "Deals", to: "/deals", icon: Handshake },
  { name: "Pipeline", to: "/pipeline", icon: SquareKanban },
];

export function Sidebar() {
  return (
    <aside className="sticky top-0 h-screen px-3 py-6">
      <div className="px-3 text-lg font-bold tracking-tight">Accountable</div>
      <nav aria-label="Sections" className="mt-7 grid gap-0.5">
        {sections.map(({ name, to, icon: Icon }) => (
          <NavLink
            key={name}
            to={to}
            end={to === "/"}
            className="flex items-center gap-3 rounded-[10px] px-3 py-2.5 font-medium text-quiet hover:text-midnight aria-[current=page]:bg-white aria-[current=page]:font-semibold aria-[current=page]:text-midnight"
          >
            <Icon className="size-4.5" strokeWidth={1.75} aria-hidden />
            {name}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
