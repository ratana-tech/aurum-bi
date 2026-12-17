import { useMemo } from "react";
import { ArrowUpRight, Crosshair, Plus, ShieldCheck, Target, WalletCards } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { loadAccountSettings, loadTrades, money, normalizeAsset, pct, type AssetSymbol, type Trade } from "@/lib/trading";
import { trpc } from "@/lib/trpc";
import MarketOverview from "@/components/MarketOverview";

export default function Dashboard() {
  const [, go] = useLocation();
  const auth = useAuth();
  const localSettings = loadAccountSettings();
  const localTrades = loadTrades();
  const journalQuery = trpc.trading.journal.list.useQuery(undefined, { enabled: auth.isAuthenticated, retry: false });
  const settingsQuery = trpc.trading.settings.get.useQuery(undefined, { enabled: auth.isAuthenticated, retry: false });

  const trades = useMemo<Trade[]>(() => {
    if (!auth.isAuthenticated) return localTrades;
    return (journalQuery.data ?? []).map(entry => ({
      id: entry.id,
      date: new Date(entry.date).toISOString().slice(0, 10),
      pair: entry.pair,
      type: entry.type === "Buy" ? "BUY" : "SELL",
      entry: Number(entry.entry),
      sl: Number(entry.stopLoss),
      tp: Number(entry.takeProfit),
      exit: Number(entry.exitPrice ?? 0),
      lots: Number(entry.lots),
      pnl: Number(entry.profitLoss ?? 0),
      status: entry.status === "Open" ? "OPEN" : Number(entry.profitLoss ?? 0) >= 0 ? "WIN" : "LOSS",
      notes: entry.notes ?? "",
    }));
  }, [auth.isAuthenticated, journalQuery.data, localTrades]);

  const balance = settingsQuery.data?.accountBalance ?? localSettings.accountBalance;
  const total = trades.reduce((sum, trade) => sum + trade.pnl, 0);
  const equity = useMemo(() => {
    let value = balance;
    const points = [{ x: "Start", v: value }];
    [...trades].sort((a, b) => a.date.localeCompare(b.date)).forEach(trade => {
      value += trade.pnl;
      points.push({ x: trade.date.slice(5), v: value });
    });
    return points;
  }, [balance, trades]);
  const maxDrawdown = useMemo(() => {
    let peak = equity[0]?.v ?? balance;
    let drawdown = 0;
    equity.forEach(point => {
      peak = Math.max(peak, point.v);
      drawdown = Math.max(drawdown, peak > 0 ? ((peak - point.v) / peak) * 100 : 0);
    });
    return drawdown;
  }, [balance, equity]);
  const wins = trades.filter(trade => trade.pnl > 0).length;
  const winRate = trades.length ? wins / trades.length * 100 : 0;
  const assetSummary = (["XAUUSD", "BTCUSD", "ETHUSD"] as AssetSymbol[]).map(asset => {
    const assetTrades = trades.filter(trade => normalizeAsset(trade.asset ?? trade.pair) === asset);
    const net = assetTrades.reduce((sum, trade) => sum + (trade.netPnl ?? trade.pnl), 0);
    return { asset, trades: assetTrades.length, net };
  });
  const dateLabel = new Intl.DateTimeFormat("en-US", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date());
  const cards = [
    ["Account Balance", money(balance), `${pct(balance ? total / balance * 100 : 0)} realized`, WalletCards, "#35c8e4"],
    ["Total Equity", money(balance + total), `${total >= 0 ? "+" : ""}${money(total)} realized`, Target, "#e9b949"],
    ["Win Rate", pct(winRate), `${trades.length} closed trades`, ShieldCheck, "#2bd897"],
    ["Max Drawdown", pct(maxDrawdown), maxDrawdown <= 2 ? "Within risk limit" : "Review risk exposure", Crosshair, "#ff8f72"],
  ] as const;

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-stretch justify-between gap-4 sm:flex-row sm:items-end">
        <div className="min-w-0"><p className="text-[#8ea4bd] text-sm">{dateLabel}</p><h2 className="text-2xl font-bold mt-1 sm:text-3xl">Good morning, Nick<span className="text-[#e9b949]">.</span></h2><p className="text-sm text-[#8ea4bd] mt-2">Your XAUUSD command center is ready.</p></div>
        <button onClick={() => go("/journal")} className="w-full justify-center bg-[#e9b949] text-[#151007] font-semibold rounded-lg px-4 py-2.5 flex items-center gap-2 hover:bg-[#f4ca6b] sm:w-auto"><Plus size={17} /> Log new trade</button>
      </div>

      <MarketOverview />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {cards.map(([label, value, sub, Icon, color]) => <div className="card p-5" key={label}><div className="flex justify-between"><div className="text-xs uppercase tracking-wider text-[#8ea4bd]">{label}</div><Icon size={18} color={color} /></div><div className="text-2xl font-bold mt-4">{value}</div><div className="text-xs mt-2 flex items-center gap-1" style={{ color }}><ArrowUpRight size={13} />{sub}</div></div>)}
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {assetSummary.map(({ asset, trades: count, net }) => <div className="card flex items-center justify-between gap-3 p-4" key={asset}><div><div className="text-xs uppercase tracking-wider text-[#8ea4bd]">{asset}</div><div className="mt-1 text-sm text-[#b7d3e4]">{count} trades</div></div><div className={`text-lg font-bold ${net >= 0 ? "text-[#2bd897]" : "text-[#ff6b7a]"}`}>{net >= 0 ? "+" : ""}{money(net)}</div></div>)}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1.55fr_1fr] gap-5">
        <div className="card min-w-0 p-4 sm:p-5"><div className="mb-4 flex flex-col gap-2 sm:mb-5 sm:flex-row sm:items-start sm:justify-between"><div className="min-w-0"><h3 className="font-semibold">Equity curve</h3><p className="text-xs text-[#8ea4bd] mt-1">Account growth • Persisted journal trades</p></div><div className="text-left sm:text-right"><div className={`text-xl font-bold ${total >= 0 ? "text-[#2bd897]" : "text-[#ff6b7a]"}`}>{total >= 0 ? "+" : ""}{money(total)}</div><div className="text-xs text-[#8ea4bd]">{pct(balance ? total / balance * 100 : 0)} return</div></div></div><div className="h-[220px] sm:h-[270px]"><ResponsiveContainer width="100%" height="100%"><AreaChart data={equity} margin={{ left: -12, right: 4 }}><defs><linearGradient id="equity-gradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#35c8e4" stopOpacity={0.35} /><stop offset="100%" stopColor="#35c8e4" stopOpacity={0} /></linearGradient></defs><CartesianGrid stroke="#1d354e" strokeDasharray="3 3" /><XAxis dataKey="x" stroke="#6d87a2" fontSize={11} /><YAxis stroke="#6d87a2" fontSize={11} width={48} /><Tooltip contentStyle={{ background: "#101d30", border: "1px solid #29445f", borderRadius: 8 }} formatter={value => money(Number(value))} /><Area type="monotone" dataKey="v" isAnimationActive={false} stroke="#35c8e4" fill="url(#equity-gradient)" strokeWidth={2} /></AreaChart></ResponsiveContainer></div></div>
        <div className="card p-5"><h3 className="font-semibold">Quick calculators</h3><p className="text-xs text-[#8ea4bd] mt-1 mb-4">Make every trade measurable.</p><div className="space-y-3">{[["Risk Calculator", "Calculate safe lot size", "/risk", ShieldCheck, "#e9b949"], ["Position Size", "Margin & exposure planning", "/position", Target, "#35c8e4"], ["Profit & Loss", "Model your trade outcome", "/pnl", ArrowUpRight, "#2bd897"]].map(([title, description, path, Icon, color]) => <button onClick={() => go(path as string)} key={title as string} className="w-full p-3 rounded-xl border border-[#203651] hover:border-[#35c8e4] flex items-center gap-3 text-left"><span className="w-9 h-9 rounded-lg grid place-items-center" style={{ background: `${color}18`, color: color as string }}><Icon size={17} /></span><span className="flex-1"><span className="block text-sm font-medium">{title as string}</span><span className="block text-xs text-[#8ea4bd] mt-0.5">{description as string}</span></span><ArrowUpRight size={15} className="text-[#55708c]" /></button>)}</div></div>
      </div>
      {(journalQuery.isLoading || settingsQuery.isLoading) && auth.isAuthenticated && <p className="text-xs text-[#55708c]">Syncing live account data…</p>}
    </div>
  );
}
