import { createFileRoute, Outlet, Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { LogoWordmark, LogoMark } from "@/components/brand/Logo";
import { ThemeToggle } from "@/components/site/ThemeToggle";
import { NetworkSwitch } from "@/components/site/NetworkSwitch";
import {
  LayoutDashboard, Radio, ArrowLeftRight, Search, Coins,
  Wallet, KeyRound, Settings, LogOut, Bell, User,
} from "lucide-react";



export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard · GATEWAY" },
      { name: "description", content: "Operator dashboard for GATEWAY — endpoints, earnings, traffic, and settings." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: DashboardLayout,
});

const nav = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
  { to: "/dashboard/endpoints", label: "Endpoints", icon: Radio, exact: false },
  { to: "/dashboard/traffic", label: "Traffic", icon: ArrowLeftRight, exact: false },
  { to: "/dashboard/discovery", label: "Discovery", icon: Search, exact: false },
  { to: "/dashboard/earnings", label: "Earnings", icon: Coins, exact: false },
  { to: "/dashboard/wallet", label: "Wallet", icon: Wallet, exact: false },
  { to: "/dashboard/api-keys", label: "API keys", icon: KeyRound, exact: false },
  { to: "/dashboard/profile", label: "Profile", icon: User, exact: false },
  { to: "/dashboard/settings", label: "Settings", icon: Settings, exact: false },
] as const;

function DashboardLayout() {
  return (
    <SidebarProvider>
      <div className="h-screen overflow-hidden flex w-full bg-background text-foreground">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0 h-screen">
          <header className="h-14 flex items-center justify-between border-b border-border/60 px-4 bg-background/60 backdrop-blur sticky top-0 z-30">
            <div className="flex items-center gap-3">
              <SidebarTrigger />
              <Breadcrumbs />
            </div>
            <div className="flex items-center gap-3">
              <NetworkSwitch className="hidden sm:inline-flex" />
              <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full border border-border text-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-signal animate-pulse" />
                <span className="text-muted-foreground">Balance</span>
                <span className="font-medium">$482.14 USDC</span>
              </div>
              <ThemeToggle />
              <button className="p-2 rounded-full hover:bg-accent transition" aria-label="Notifications">
                <Bell size={16} />
              </button>
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-signal to-aurora flex items-center justify-center text-xs font-medium">
                HS
              </div>
            </div>

          </header>
          <main
            id="dashboard-scroll"
            data-scroll-restoration-id="dashboard-main"
            className="flex-1 overflow-y-auto"
          >
            <Outlet />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

function Breadcrumbs() {
  const pathname = useRouterState({ select: (r) => r.location.pathname });
  const label = nav.find((n) => (n.exact ? pathname === n.to : pathname.startsWith(n.to)))?.label ?? "Dashboard";
  return (
    <div className="hidden sm:flex items-center gap-2 text-sm">
      <span className="text-muted-foreground">GATEWAY</span>
      <span className="text-muted-foreground">/</span>
      <span>{label}</span>
    </div>
  );
}

function AppSidebar() {
  const pathname = useRouterState({ select: (r) => r.location.pathname });
  const [scrolledSection, setScrolledSection] = useState<string | null>(null);

  useEffect(() => {
    setScrolledSection(null);
    const scroller = document.getElementById("dashboard-scroll");
    if (!scroller) return;
    const sections = Array.from(
      scroller.querySelectorAll<HTMLElement>("[data-nav-section]")
    );
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      () => {
        const scrollerTop = scroller.getBoundingClientRect().top;
        let best: { id: string; dist: number } | null = null;
        for (const el of sections) {
          const id = el.getAttribute("data-nav-section");
          if (!id) continue;
          const dist = Math.abs(el.getBoundingClientRect().top - scrollerTop - 80);
          if (!best || dist < best.dist) best = { id, dist };
        }
        setScrolledSection(best?.id ?? null);
      },
      { root: scroller, threshold: [0, 0.25, 0.5, 0.75, 1] }
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [pathname]);

  const activePath = scrolledSection ?? pathname;

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <Link to="/" className="flex items-center gap-2 px-2 py-3">
          <LogoMark size={22} className="text-signal" />
          <span className="font-display italic tracking-[0.18em] text-sm group-data-[collapsible=icon]:hidden">
            GATEWAY
          </span>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Operator</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {nav.map((n) => {
                const active = n.exact ? activePath === n.to : activePath.startsWith(n.to);
                return (
                  <SidebarMenuItem key={n.to}>
                    <SidebarMenuButton asChild isActive={active}>
                      <Link to={n.to} className="flex items-center gap-2">
                        <n.icon className="h-4 w-4" />
                        <span>{n.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <Link
          to="/"
          className="flex items-center gap-2 px-2 py-2 text-xs text-muted-foreground hover:text-foreground transition group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
          title="Sign out"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span className="group-data-[collapsible=icon]:hidden">Sign out</span>
        </Link>
      </SidebarFooter>
    </Sidebar>
  );
}
