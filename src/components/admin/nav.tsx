import { Link, useLocation } from "react-router";
import { cn } from "@/lib/utils";

const ITEMS = [
  { to: "/", label: "Orders", icon: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6" },
  { to: "/products", label: "Products", icon: "M12 3c-4 4-4 8 0 9s4 6 0 9M7 6a7 9 0 1 0 10 0" },
  { to: "/website", label: "Website", icon: "M3 5h18v14H3zM3 9h18" },
  { to: "/bulk", label: "Bulk", icon: "M4 8l8-4 8 4-8 4-8-4zM4 8v8l8 4 8-4V8" },
  {
    to: "/settings",
    label: "Shop info",
    icon: "M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4",
  },
] as const;

export type NavBadges = Partial<Record<(typeof ITEMS)[number]["to"], number>>;

function isActive(pathname: string, to: string) {
  return to === "/" ? pathname === "/" || pathname.startsWith("/orders") : pathname.startsWith(to);
}

function Icon({ d }: { d: string }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={d} />
    </svg>
  );
}

export function SidebarNav({ badges }: { badges: NavBadges }) {
  const { pathname } = useLocation();
  return (
    <nav aria-label="Admin" className="flex flex-col gap-1">
      {ITEMS.map((item) => {
        const active = isActive(pathname, item.to);
        const badge = badges[item.to];
        return (
          <Link
            key={item.to}
            to={item.to}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-medium",
              active ? "bg-graphite text-white" : "text-graphite hover:bg-mist",
            )}
          >
            <Icon d={item.icon} />
            <span className="flex-1">{item.label}</span>
            {badge ? (
              <span
                className={cn(
                  "rounded-full px-2 text-xs font-semibold",
                  active ? "bg-white/15" : "bg-accent/15 text-accent-strong",
                )}
              >
                {badge}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}

export function TabBar({ badges }: { badges: NavBadges }) {
  const { pathname } = useLocation();
  return (
    <nav
      aria-label="Admin"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-[#E5E5EA] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
    >
      {ITEMS.map((item) => {
        const active = isActive(pathname, item.to);
        const badge = badges[item.to];
        return (
          <Link
            key={item.to}
            to={item.to}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium",
              active ? "text-accent-strong" : "text-[#8E8E93]",
            )}
          >
            <Icon d={item.icon} />
            {item.label}
            {badge ? (
              <span className="absolute top-2 left-[56%] flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent px-1 text-[11px] font-bold text-ink">
                {badge}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
