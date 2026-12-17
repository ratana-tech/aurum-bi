import {
  BarChart3,
  Calculator,
  ChartCandlestick,
  ChevronRight,
  CircleDollarSign,
  Gauge,
  LayoutDashboard,
  Menu,
  NotebookPen,
  PanelLeftClose,
  PanelLeftOpen,
  Settings2,
  TrendingUp,
  WifiOff,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useGoldPrice } from "@/hooks/useGoldPrice";

const items = [
  ["Overview", "/", LayoutDashboard],
  ["Risk Calculator", "/risk", Gauge],
  ["Position Size", "/position", Calculator],
  ["Profit & Loss", "/pnl", CircleDollarSign],
  ["Trading Journal", "/journal", NotebookPen],
  ["Monthly Performance", "/monthly", BarChart3],
  ["Statistics", "/stats", TrendingUp],
  ["Compounding", "/compounding", ChartCandlestick],
] as const;

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [location, setLocation] = useLocation();
  const { price, changePercent, status } = useGoldPrice();
  const active = location === "/settings" ? "Settings" : items.find(item => item[1] === location)?.[0] || "Overview";
  const hasQuote = price !== null && (status === "live" || status === "fallback");
  const isLive = status === "live" && price !== null;
  const feedLabel = hasQuote
    ? `Gold ${price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : status === "reconnecting"
      ? "Gold feed reconnecting"
      : status === "offline"
        ? "Gold feed offline"
        : "Connecting to gold feed";
  const feedDetail = hasQuote && changePercent !== null
    ? `${changePercent >= 0 ? "+" : ""}${changePercent.toFixed(2)}%`
    : status === "fallback"
      ? "REST fallback"
      : "PAXG/USDT proxy";

  useEffect(() => {
    setMobileOpen(false);
  }, [location]);

  const navigate = (path: string) => {
    setLocation(path);
    setMobileOpen(false);
  };

  return (
    <div className="min-h-screen overflow-x-hidden">
      {mobileOpen && (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-[#020810]/70 backdrop-blur-[2px] lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
        />
      )}

      <aside
        id="mobile-navigation"
        className={`fixed inset-y-0 left-0 z-40 flex w-[288px] -translate-x-full flex-col border-r border-[#203651] bg-[var(--sidebar)] shadow-2xl transition-transform duration-200 lg:translate-x-0 lg:shadow-none ${
          mobileOpen ? "translate-x-0" : ""
        } ${collapsed ? "lg:w-[76px]" : "lg:w-[252px]"}`}
        aria-label="Primary navigation"
      >
        <div className="flex h-full flex-col">
          <div className="flex min-h-[76px] items-center gap-3 border-b border-[#203651] px-5">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#e9b949] font-black text-[#151007]">X</div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="font-bold tracking-wide">AURUM<span className="text-[#e9b949]">.BI</span></div>
                <div className="truncate text-[10px] tracking-widest text-[#8ea4bd]">TRADING INTELLIGENCE</div>
              </div>
            )}
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="ml-auto rounded-lg p-2 text-[#8ea4bd] hover:bg-[#122b42] hover:text-white lg:hidden"
              aria-label="Close navigation"
            >
              <X size={18} />
            </button>
            <button
              type="button"
              onClick={() => setCollapsed(!collapsed)}
              className="ml-auto hidden rounded-lg p-1 text-[#8ea4bd] hover:text-white lg:block"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-expanded={!collapsed}
            >
              {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 py-5" aria-label="Workspace">
            <div className="mb-3 px-3 text-[10px] uppercase tracking-[.18em] text-[#55708c]">Workspace</div>
            {items.map(([label, path, Icon]) => {
              const isActive = location === path;
              return (
                <button
                  type="button"
                  key={path}
                  onClick={() => navigate(path)}
                  className={`mb-1 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
                    isActive
                      ? "border border-[#245d78] bg-[#183d56] text-[#eafcff]"
                      : "text-[#8ea4bd] hover:bg-[#122b42] hover:text-white"
                  }`}
                  title={label}
                  aria-current={isActive ? "page" : undefined}
                >
                  <Icon size={17} className={isActive ? "text-[#35c8e4]" : ""} />
                  {!collapsed && (
                    <>
                      <span className="min-w-0 flex-1 truncate text-left">{label}</span>
                      {isActive && <ChevronRight size={14} />}
                    </>
                  )}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => navigate("/settings")}
              className={`mb-1 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
                location === "/settings"
                  ? "border border-[#245d78] bg-[#183d56] text-[#eafcff]"
                  : "text-[#8ea4bd] hover:bg-[#122b42] hover:text-white"
              }`}
              title="Settings"
              aria-current={location === "/settings" ? "page" : undefined}
            >
              <Settings2 size={17} className={location === "/settings" ? "text-[#35c8e4]" : ""} />
              {!collapsed && (
                <>
                  <span className="min-w-0 flex-1 truncate text-left">Settings</span>
                  {location === "/settings" && <ChevronRight size={14} />}
                </>
              )}
            </button>
          </nav>

          <div className="mt-auto p-4">
            <div className="flex items-center gap-3 rounded-xl border border-[#203651] p-3">
              <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#263e59] text-xs font-bold">NT</div>
              {!collapsed && (
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold">Nick Trader</div>
                  <div className="text-[10px] text-[#8ea4bd]">XAUUSD • 1:1000</div>
                </div>
              )}
              <button
                type="button"
                onClick={() => navigate("/settings")}
                className="ml-auto rounded-lg p-1 text-[#8ea4bd] hover:bg-[#122b42] hover:text-white"
                aria-label="Open settings"
              >
                <Settings2 size={15} />
              </button>
            </div>
          </div>
        </div>
      </aside>

      <main className={`${collapsed ? "lg:ml-[76px]" : "lg:ml-[252px]"} min-w-0 transition-all duration-200`}>
        <header className="sticky top-0 z-20 flex min-h-[76px] items-center justify-between gap-3 border-b border-[#203651] bg-[#08111f]/90 px-4 backdrop-blur sm:px-5 lg:px-7">
          <div className="min-w-0">
            <div className="truncate text-[10px] uppercase tracking-[.16em] text-[#55708c] sm:text-[11px] sm:tracking-[.2em]">Workspace / {active}</div>
            <h1 className="mt-1 truncate text-lg font-semibold sm:text-xl">{active}</h1>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <div className={`hidden items-center gap-2 rounded-lg border border-[#203651] px-3 py-2 text-xs sm:flex ${isLive ? "text-[#b7d3e4]" : "text-[#8ea4bd]"}`}>
              <span className={`h-2 w-2 rounded-full ${isLive ? "animate-pulse bg-[#2bd897]" : status === "offline" ? "bg-[#ff6b7a]" : status === "fallback" ? "bg-[#e9b949]" : "animate-pulse bg-[#e9b949]"}`} />
              {hasQuote ? (
                <>
                  <span>{feedLabel}</span>
                  <span className={changePercent !== null && changePercent >= 0 ? "text-[#2bd897]" : "text-[#ff6b7a]"}>{feedDetail}</span>
                </>
              ) : (
                <>
                  <WifiOff size={13} />
                  <span>{feedLabel}</span>
                  <span className="text-[#55708c]">{feedDetail}</span>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-[#203651] p-2 text-[#8ea4bd] hover:bg-[#122b42] hover:text-white lg:hidden"
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation"
            >
              <Menu size={18} />
            </button>
          </div>
        </header>
        <div className="mx-auto max-w-[1500px] p-4 sm:p-5 lg:p-7">{children}</div>
      </main>
    </div>
  );
}
