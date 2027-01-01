import { Building2, Handshake, LayoutDashboard, SquareKanban, Users } from "lucide-react";
import { NavLink } from "react-router";

const sections = [
  { name: "Dashboard", to: "/", icon: LayoutDashboard },
  { name: "Organizations", to: "/organizations", icon: Building2 },
  { name: "Contacts", to: "/contacts", icon: Users },
  { name: "Deals", to: "/deals", icon: Handshake },
  { name: "Pipeline", to: "/pipeline", icon: SquareKanban },
];

export function Sidebar() {
  return (
    <aside className="sticky top-0 h-screen px-3 py-6">
      <div className="px-3 text-[18px] font-bold tracking-[-0.02em]">Accountable</div>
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
