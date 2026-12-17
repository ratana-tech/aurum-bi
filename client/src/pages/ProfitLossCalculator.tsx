import { useState } from "react";
import { ArrowDownRight, ArrowUpRight, Info } from "lucide-react";
import { money, pnl } from "@/lib/trading";

export default function ProfitLossCalculator() {
  const [entry, setEntry] = useState(2400);
  const [exit, setExit] = useState(2410);
  const [lots, setLots] = useState(0.1);
  const [direction, setDirection] = useState(1);
  const value = pnl(entry, exit, lots, direction);

  return (
    <div className="max-w-5xl space-y-5">
      <div className="card p-4 sm:p-6">
        <h2 className="text-lg font-semibold sm:text-xl">Profit &amp; Loss Calculator</h2>
        <p className="mt-1 text-sm text-[#8ea4bd]">Model the outcome before the market decides it for you.</p>
      </div>
      <div className="grid gap-5 lg:grid-cols-[1.1fr_.9fr]">
        <div className="card space-y-4 p-4 sm:p-6">
          {[
            ["Entry price", entry, setEntry],
            ["Exit price", exit, setExit],
            ["Lots", lots, setLots],
          ].map(([label, currentValue, setter]) => (
            <label className="block" key={label as string}>
              <span className="text-xs uppercase tracking-wider text-[#8ea4bd]">{label as string}</span>
              <input
                type="number"
                step="0.01"
                value={currentValue as number}
                onChange={event => (setter as (value: number) => void)(Number(event.target.value))}
                className="mt-2 w-full rounded-lg border border-[#29445f] bg-[#0b1829] p-3 outline-none focus:border-[#35c8e4]"
              />
            </label>
          ))}
          <div>
            <span className="text-xs uppercase tracking-wider text-[#8ea4bd]">Direction</span>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button onClick={() => setDirection(1)} className={`rounded-lg border p-3 ${direction === 1 ? "border-[#2bd897] bg-[#2bd897]/10 text-[#2bd897]" : "border-[#29445f] text-[#8ea4bd]"}`}>
                <ArrowUpRight className="mr-2 inline" size={16} />BUY
              </button>
              <button onClick={() => setDirection(-1)} className={`rounded-lg border p-3 ${direction === -1 ? "border-[#ff6b7a] bg-[#ff6b7a]/10 text-[#ff6b7a]" : "border-[#29445f] text-[#8ea4bd]"}`}>
                <ArrowDownRight className="mr-2 inline" size={16} />SELL
              </button>
            </div>
          </div>
          <div className="flex gap-2 rounded-lg bg-[#122b42] p-3 text-xs text-[#b7d3e4]">
            <Info size={15} className="shrink-0 text-[#35c8e4]" />
            <span>ការពន្យល់៖ P&amp;L = (Exit − Entry) × Lots × 100 × Direction។ Buy = 1 និង Sell = −1។</span>
          </div>
        </div>
        <div className="card flex flex-col justify-center p-4 sm:p-6">
          <div className="text-xs uppercase tracking-wider text-[#8ea4bd]">Estimated profit / loss</div>
          <div className={`mt-3 text-4xl font-bold sm:text-5xl ${value >= 0 ? "text-[#2bd897]" : "text-[#ff6b7a]"}`}>
            {value >= 0 ? "+" : "-"}{money(Math.abs(value))}
          </div>
          <div className="mt-3 text-sm text-[#8ea4bd]">{direction === 1 ? "Buy" : "Sell"} {lots.toFixed(2)} lots • {Math.abs(exit - entry).toFixed(2)} price move</div>
        </div>
      </div>
    </div>
  );
}
