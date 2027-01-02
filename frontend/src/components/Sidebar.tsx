import { useState } from "react";
import {
  Building2,
  Handshake,
  LayoutDashboard,
  Moon,
  SquareKanban,
  Sun,
  Users,
} from "lucide-react";
import { NavLink } from "react-router";
import { changeMode, storedMode } from "@/lib/mode";

const sections = [
  { name: "Dashboard", to: "/", icon: LayoutDashboard },
  { name: "Organizations", to: "/organizations", icon: Building2 },
  { name: "Contacts", to: "/contacts", icon: Users },
  { name: "Deals", to: "/deals", icon: Handshake },
  { name: "Pipeline", to: "/pipeline", icon: SquareKanban },
];

const item =
  "flex items-center gap-3 rounded-[10px] px-3 py-2.5 font-medium text-quiet hover:text-ink";
const iconStyle = { className: "size-4.5", strokeWidth: 1.75, "aria-hidden": true } as const;

/** The label names the mode that a click turns on. */
function ModeToggle() {
  const [mode, setMode] = useState(storedMode);
  const other = mode === "light" ? "dark" : "light";

  function change() {
    changeMode(other);
    setMode(other);
  }

  return (
    <button type="button" className={`${item} mt-auto`} onClick={change}>
      {other === "dark" ? <Moon {...iconStyle} /> : <Sun {...iconStyle} />}
      {other === "dark" ? "Dark mode" : "Light mode"}
    </button>
  );
}

export function Sidebar() {
  return (
    <aside className="sticky top-0 flex h-screen flex-col px-3 py-6">
      <div className="px-3 text-[18px] font-bold tracking-[-0.02em]">Accountable</div>
      <nav aria-label="Sections" className="mt-7 grid gap-0.5">
        {sections.map(({ name, to, icon: Icon }) => (
          <NavLink
            key={name}
            to={to}
            end={to === "/"}
            className={`${item} aria-[current=page]:bg-panel aria-[current=page]:font-semibold aria-[current=page]:text-ink`}
          >
            <Icon {...iconStyle} />
            {name}
          </NavLink>
        ))}
      </nav>
      <ModeToggle />
    </aside>
  );
}
