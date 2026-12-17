import { Activity, Clock3, Wifi, WifiOff } from "lucide-react";
import { useMarketPrices, type MarketQuote } from "@/hooks/useMarketPrices";
import type { AssetSymbol } from "@/lib/trading";

const metadata: Record<AssetSymbol, { name: string; color: string }> = {
  XAUUSD: { name: "Gold", color: "#e9b949" },
  BTCUSD: { name: "Bitcoin", color: "#f7931a" },
  ETHUSD: { name: "Ethereum", color: "#8b9dff" },
};

function QuoteCard({ quote }: { quote: MarketQuote }) {
  const item = metadata[quote.asset];
  const positive = (quote.changePercent ?? 0) >= 0;
  const connected = quote.status === "live" || quote.status === "fallback";
  return <div className="min-w-0 rounded-xl border border-[#203651] bg-[#0b1829]/80 p-4">
    <div className="flex items-start justify-between gap-3"><div className="min-w-0"><div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} /><span className="font-semibold">{quote.asset}</span></div><div className="mt-1 truncate text-xs text-[#8ea4bd]">{item.name}</div></div><span className={`flex items-center gap-1 text-[10px] uppercase tracking-wider ${connected ? "text-[#2bd897]" : quote.status === "offline" ? "text-[#ff6b7a]" : "text-[#e9b949]"}`}>{connected ? <Wifi size={12} /> : <WifiOff size={12} />}{quote.status}</span></div>
    <div className="mt-4 text-2xl font-bold tabular-nums">{quote.price === null ? "—" : quote.price.toLocaleString("en-US", { minimumFractionDigits: quote.asset === "BTCUSD" ? 2 : 2, maximumFractionDigits: 2 })}</div>
    <div className={`mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs ${positive ? "text-[#2bd897]" : "text-[#ff6b7a]"}`}><span>{quote.change === null ? "No change data" : `${positive ? "+" : ""}${quote.change.toFixed(2)}`}</span><span>{quote.changePercent === null ? "—" : `${positive ? "+" : ""}${quote.changePercent.toFixed(2)}%`}</span></div>
    <div className="mt-3 border-t border-[#203651] pt-2 text-[10px] leading-4 text-[#55708c]">Updated {quote.updatedAt ? new Date(quote.updatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "—"}<br /><span className="truncate">{quote.source}</span></div>
  </div>;
}

export default function MarketOverview() {
  const { quotes, clock, goldMarket } = useMarketPrices();
  return <section className="card min-w-0 p-4 sm:p-5" aria-labelledby="market-overview-title">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div><div className="flex items-center gap-2"><Activity size={17} className="text-[#35c8e4]" /><h3 id="market-overview-title" className="font-semibold">Live market overview</h3></div><p className="mt-1 text-xs text-[#8ea4bd]">Crypto feeds are USDT-based proxies; gold uses the existing PAXGUSDT proxy.</p></div><div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-[#55708c]"><span className="flex items-center gap-1"><Clock3 size={12} /> Cambodia {clock.cambodia}</span><span>UTC {clock.utc}</span><span className={goldMarket.open ? "text-[#2bd897]" : "text-[#ff6b7a]"}>Gold {goldMarket.open ? "open" : "closed"}</span></div></div>
    <div className="mt-4 grid gap-3 md:grid-cols-3"><QuoteCard quote={quotes.BTCUSD} /><QuoteCard quote={quotes.ETHUSD} /><QuoteCard quote={quotes.XAUUSD} /></div>
    {!goldMarket.open && <p className="mt-3 text-[11px] text-[#8ea4bd]">{goldMarket.nextOpen}. Holiday calendars are not available from the current public proxy.</p>}
  </section>;
}
