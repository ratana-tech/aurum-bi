import { useEffect, useState } from "react";
import { Calculator, Info, ShieldCheck } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import { loadAccountSettings, money } from "@/lib/trading";
import { trpc } from "@/lib/trpc";

export default function RiskCalculator() {
  const auth = useAuth();
  const [balance, setBalance] = useState(() => loadAccountSettings().accountBalance);
  const [risk, setRisk] = useState(2);
  const [sl, setSl] = useState(50);
  const settingsQuery = trpc.trading.settings.get.useQuery(undefined, { enabled: auth.isAuthenticated, retry: false });

  useEffect(() => {
    if (settingsQuery.data) setBalance(Number(settingsQuery.data.accountBalance));
  }, [settingsQuery.data]);

  const riskAmount = balance * risk / 100;
  const lots = sl > 0 ? riskAmount / (sl * 1) : 0;

  return (
    <div className="max-w-5xl space-y-5">
      <div className="card grid-bg p-4 sm:p-6"><div className="flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#e9b949]/15 text-[#e9b949] sm:h-11 sm:w-11"><ShieldCheck /></span><div className="min-w-0"><h2 className="text-lg font-semibold sm:text-xl">XAUUSD Risk Calculator</h2><p className="text-sm text-[#8ea4bd]">Define risk first. Let the position follow.</p></div></div></div>
      <div className="grid lg:grid-cols-[1.1fr_.9fr] gap-5">
        <div className="card space-y-5 p-4 sm:p-6"><h3 className="font-semibold flex items-center gap-2"><Calculator size={17} className="text-[#35c8e4]" />Trade parameters</h3>
          <label className="block"><span className="text-xs text-[#8ea4bd] uppercase tracking-wider">Account balance ($)</span><input type="number" min="1" value={balance} onChange={event => setBalance(Number(event.target.value))} className="mt-2 w-full bg-[#0b1829] border border-[#29445f] rounded-lg px-3 py-3 outline-none focus:border-[#35c8e4]" /></label>
          <label className="block"><span className="text-xs text-[#8ea4bd] uppercase tracking-wider">Risk percentage (%)</span><input type="number" step="0.1" value={risk} onChange={event => setRisk(Number(event.target.value))} className="mt-2 w-full bg-[#0b1829] border border-[#29445f] rounded-lg px-3 py-3 outline-none focus:border-[#35c8e4]" /></label>
          <label className="block"><span className="text-xs text-[#8ea4bd] uppercase tracking-wider">Stop loss (pips)</span><input type="number" min="1" value={sl} onChange={event => setSl(Number(event.target.value))} className="mt-2 w-full bg-[#0b1829] border border-[#29445f] rounded-lg px-3 py-3 outline-none focus:border-[#35c8e4]" /></label>
          <div className="rounded-lg bg-[#122b42] p-4 text-sm text-[#b7d3e4] flex gap-3"><Info size={17} className="text-[#35c8e4] shrink-0 mt-0.5" /><div><b className="text-white">ការពន្យល់ជាភាសាខ្មែរ</b><p className="mt-1 text-xs leading-5">Lot Size = (Balance × Risk%) ÷ (SL pips × 1)។ លទ្ធផលនេះជួយកំណត់ទំហំ lot ដោយមិនឲ្យការខាតបង់លើសកម្រិតហានិភ័យដែលអ្នកបានកំណត់។</p></div></div>
        </div>
        <div className="card flex flex-col justify-between p-4 sm:p-6"><div><div className="text-xs uppercase tracking-wider text-[#8ea4bd]">Amount at risk</div><div className="mt-2 text-3xl font-bold text-[#e9b949] sm:text-4xl">{money(riskAmount)}</div><div className="text-sm text-[#8ea4bd] mt-1">{risk}% of account balance</div></div><div className="border-t border-[#203651] my-5 sm:my-6" /><div><div className="text-xs uppercase tracking-wider text-[#8ea4bd]">Recommended lot size</div><div className="mt-2 text-4xl font-bold text-[#35c8e4] sm:text-5xl">{lots.toFixed(2)} <span className="text-lg text-[#8ea4bd]">lots</span></div><div className="text-sm text-[#8ea4bd] mt-2">Based on {sl} pips stop loss</div></div><div className="mt-5 rounded-lg border border-[#2bd897]/25 bg-[#2bd897]/8 p-3 text-xs text-[#a9e9d0] sm:mt-6">Risk is controlled at {risk}%. Your maximum loss at stop is {money(riskAmount)}.</div></div>
      </div>
    </div>
  );
}
