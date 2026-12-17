import { useEffect, useState } from "react";
import { BadgeDollarSign, Info, Radio } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import { loadAccountSettings, money } from "@/lib/trading";
import { useGoldPrice } from "@/hooks/useGoldPrice";
import { trpc } from "@/lib/trpc";

export default function PositionSizeCalculator() {
  const auth = useAuth();
  const [leverage, setLeverage] = useState(() => loadAccountSettings().leverage);
  const [lots, setLots] = useState(0.1);
  const [gold, setGold] = useState(2400);
  const [goldManuallyEdited, setGoldManuallyEdited] = useState(false);
  const [contract, setContract] = useState(100);
  const { price: liveGoldPrice, status: goldFeedStatus, updatedAt: goldUpdatedAt } = useGoldPrice();
  const settingsQuery = trpc.trading.settings.get.useQuery(undefined, { enabled: auth.isAuthenticated, retry: false });

  useEffect(() => {
    if (settingsQuery.data) setLeverage(Number(settingsQuery.data.leverage));
  }, [settingsQuery.data]);

  useEffect(() => {
    if (liveGoldPrice !== null && !goldManuallyEdited) setGold(liveGoldPrice);
  }, [goldManuallyEdited, liveGoldPrice]);

  const notional = lots * gold * contract;
  const margin = leverage > 0 ? notional / leverage : 0;
  const hasQuote = (goldFeedStatus === "live" || goldFeedStatus === "fallback") && liveGoldPrice !== null;
  const quoteLabel = goldFeedStatus === "live" ? "Live PAXG/USDT" : goldFeedStatus === "fallback" ? "REST fallback" : goldFeedStatus === "reconnecting" ? "Reconnecting…" : "Manual / fallback";

  return (
    <div className="max-w-5xl space-y-5">
      <div className="card p-4 sm:p-6"><div className="flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#35c8e4]/15 text-[#35c8e4] sm:h-11 sm:w-11"><BadgeDollarSign /></span><div className="min-w-0"><h2 className="text-lg font-semibold sm:text-xl">Position Size &amp; Margin</h2><p className="text-sm text-[#8ea4bd]">Understand exposure before you click buy or sell.</p></div></div></div>
      <div className="grid lg:grid-cols-[1.1fr_.9fr] gap-5">
        <div className="card space-y-4 p-4 sm:p-6">
          <label className="block"><span className="text-xs uppercase tracking-wider text-[#8ea4bd]">Leverage</span><input type="number" min="1" value={leverage} onChange={event => setLeverage(Number(event.target.value))} className="mt-2 w-full bg-[#0b1829] border border-[#29445f] rounded-lg p-3 outline-none focus:border-[#35c8e4]" /></label>
          <label className="block"><span className="text-xs uppercase tracking-wider text-[#8ea4bd]">Lot size</span><input type="number" min="0.01" step="0.01" value={lots} onChange={event => setLots(Number(event.target.value))} className="mt-2 w-full bg-[#0b1829] border border-[#29445f] rounded-lg p-3 outline-none focus:border-[#35c8e4]" /></label>
          <label className="block"><span className="flex items-center justify-between text-xs uppercase tracking-wider text-[#8ea4bd]"><span>Gold price (USD)</span><span className={`normal-case flex items-center gap-1 ${hasQuote ? "text-[#2bd897]" : "text-[#8ea4bd]"}`}><Radio size={12} />{quoteLabel}</span></span><input type="number" min="0" step="0.01" value={gold} onChange={event => { setGold(Number(event.target.value)); setGoldManuallyEdited(true); }} className="mt-2 w-full bg-[#0b1829] border border-[#29445f] rounded-lg p-3 outline-none focus:border-[#35c8e4]" />{hasQuote && goldUpdatedAt && <span className="block text-[11px] text-[#55708c] mt-1">Quote update {new Date(goldUpdatedAt).toLocaleTimeString()}</span>}</label>
          <label className="block"><span className="text-xs uppercase tracking-wider text-[#8ea4bd]">Contract size (oz/lot)</span><input type="number" value={contract} onChange={event => setContract(Number(event.target.value))} className="mt-2 w-full bg-[#0b1829] border border-[#29445f] rounded-lg p-3 outline-none focus:border-[#35c8e4]" /></label>
          <div className="text-xs leading-5 text-[#8ea4bd] flex gap-2 pt-2"><Info size={15} className="text-[#35c8e4] shrink-0" />ការពន្យល់៖ Notional Value = Lots × Gold Price × Contract Size។ Required Margin = Notional Value ÷ Leverage។</div>
        </div>
        <div className="card space-y-6 p-4 sm:space-y-7 sm:p-6"><div><div className="text-xs text-[#8ea4bd] uppercase tracking-wider">Notional value</div><div className="mt-2 text-3xl font-bold sm:text-4xl">{money(notional)}</div><div className="text-xs text-[#8ea4bd] mt-1">Total market exposure</div></div><div><div className="text-xs text-[#8ea4bd] uppercase tracking-wider">Required margin</div><div className="mt-2 text-3xl font-bold text-[#35c8e4] sm:text-4xl">{money(margin)}</div><div className="text-xs text-[#8ea4bd] mt-1">At 1:{leverage} leverage</div></div><div className="rounded-lg border border-[#e9b949]/25 bg-[#e9b949]/10 p-3 text-xs text-[#f5d98c] sm:p-4">A {lots.toFixed(2)} lot XAUUSD position represents {money(notional)} of exposure.</div></div>
      </div>
    </div>
  );
}
