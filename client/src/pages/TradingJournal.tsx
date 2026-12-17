import { useEffect, useMemo, useState } from "react";
import { Plus, RefreshCw, Trash2 } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import { calculateAssetPnl, getContractSpec, loadContractSpecs, loadTrades, money, normalizeAsset, normalizeTrade, saveTrades, type AssetSymbol, type BrokerName, type ContractSpec, type Trade } from "@/lib/trading";
import { trpc } from "@/lib/trpc";

const assets: AssetSymbol[] = ["XAUUSD", "BTCUSD", "ETHUSD"];
const brokers: BrokerName[] = ["Exness", "Investizo", "Custom Broker"];
const emptyForm = { asset: "XAUUSD" as AssetSymbol, broker: "Custom Broker" as BrokerName, type: "BUY" as "BUY" | "SELL", entry: 2400, exit: 2410, lots: 0.1, fees: 0, notes: "" };

function defaultPrice(asset: AssetSymbol) {
  return asset === "BTCUSD" ? 90000 : asset === "ETHUSD" ? 3000 : 2400;
}

export default function TradingJournal() {
  const auth = useAuth();
  const [localTrades, setLocalTrades] = useState<Trade[]>(() => loadTrades());
  const [form, setForm] = useState(emptyForm);
  const [localSpecs, setLocalSpecs] = useState<ContractSpec[]>(() => loadContractSpecs());
  const journalQuery = trpc.trading.journal.list.useQuery(undefined, { enabled: auth.isAuthenticated, retry: false });
  const contractQuery = trpc.trading.contracts.list.useQuery(undefined, { enabled: auth.isAuthenticated, retry: false });
  const utils = trpc.useUtils();
  const createMutation = trpc.trading.journal.create.useMutation({
    onSuccess: async () => {
      await utils.trading.journal.list.invalidate();
      setForm(current => ({ ...current, notes: "", fees: 0 }));
    },
  });
  const deleteMutation = trpc.trading.journal.delete.useMutation({ onSuccess: () => utils.trading.journal.list.invalidate() });

  useEffect(() => {
    if (!auth.isAuthenticated) saveTrades(localTrades);
  }, [auth.isAuthenticated, localTrades]);

  const serverSpecs = useMemo<ContractSpec[]>(() => (contractQuery.data ?? []).map(spec => ({
    asset: normalizeAsset(spec.asset), broker: (spec.broker as BrokerName) || "Custom Broker", minLotSize: Number(spec.minLotSize), lotStep: Number(spec.lotStep), contractSize: Number(spec.contractSize), tickSize: Number(spec.tickSize), tickValue: Number(spec.tickValue), pnlMultiplier: Number(spec.pnlMultiplier), accountCurrency: spec.accountCurrency, source: "user-configured",
  })), [contractQuery.data]);
  const activeSpecs = auth.isAuthenticated ? serverSpecs : localSpecs;
  const currentSpec = getContractSpec(form.asset, form.broker, activeSpecs);
  const previewGrossPnl = calculateAssetPnl(form.asset, form.entry, form.exit, form.lots, form.type === "BUY" ? 1 : -1, currentSpec);
  const previewNetPnl = previewGrossPnl - form.fees;

  const trades = useMemo<Trade[]>(() => {
    if (!auth.isAuthenticated) return localTrades.map(normalizeTrade);
    return (journalQuery.data ?? []).map(entry => {
      const asset = normalizeAsset(entry.asset ?? entry.pair);
      const gross = Number(entry.profitLoss ?? 0);
      const fees = Number(entry.fees ?? 0);
      const net = Number(entry.netProfitLoss ?? gross - fees);
      return normalizeTrade({
        id: entry.id, date: new Date(entry.date).toISOString().slice(0, 10), pair: asset, asset, broker: entry.broker ?? "Custom Broker",
        type: entry.type === "Buy" ? "BUY" : "SELL", entry: Number(entry.entry), sl: Number(entry.stopLoss), tp: Number(entry.takeProfit), exit: Number(entry.exitPrice ?? 0), lots: Number(entry.lots), pnl: gross, fees, netPnl: net,
        status: entry.status === "Open" ? "OPEN" : net > 0 ? "WIN" : net < 0 ? "LOSS" : "BREAK_EVEN", notes: entry.notes ?? "",
      });
    });
  }, [auth.isAuthenticated, journalQuery.data, localTrades]);

  const total = trades.reduce((sum, trade) => sum + (trade.netPnl ?? trade.pnl), 0);
  const updateAsset = (asset: AssetSymbol) => setForm(current => ({ ...current, asset, entry: defaultPrice(asset), exit: defaultPrice(asset) + (asset === "BTCUSD" ? 100 : 1), lots: asset === "ETHUSD" ? 0.1 : asset === "BTCUSD" ? 0.01 : 0.1 }));

  const add = () => {
    if (!Number.isFinite(form.entry) || !Number.isFinite(form.exit) || !Number.isFinite(form.lots) || form.lots < currentSpec.minLotSize) return;
    if (auth.isAuthenticated) {
      createMutation.mutate({ asset: form.asset, pair: form.asset, broker: form.broker, type: form.type, entry: form.entry, exit: form.exit, lots: form.lots, fees: form.fees, sl: 0, tp: 0, notes: form.notes });
      return;
    }
    const value = previewGrossPnl;
    setLocalTrades(current => [normalizeTrade({ id: crypto.randomUUID(), date: new Date().toISOString().slice(0, 10), pair: form.asset, asset: form.asset, broker: form.broker, type: form.type, entry: form.entry, sl: 0, tp: 0, exit: form.exit, lots: form.lots, pnl: value, fees: form.fees, netPnl: previewNetPnl, status: previewNetPnl > 0 ? "WIN" : previewNetPnl < 0 ? "LOSS" : "BREAK_EVEN", notes: form.notes }), ...current]);
    setForm(current => ({ ...current, notes: "", fees: 0 }));
  };

  const remove = (id: string | number) => {
    if (!window.confirm("Delete this trade permanently? This action cannot be undone.")) return;
    if (auth.isAuthenticated) deleteMutation.mutate({ id: Number(id) });
    else setLocalTrades(current => current.filter(trade => trade.id !== id));
  };

  return <div className="space-y-5">
    <div className="card flex flex-col items-stretch justify-between gap-4 p-4 sm:flex-row sm:items-center sm:p-6">
      <div><h2 className="text-xl font-semibold">Trading Journal</h2><p className="mt-1 text-sm text-[#8ea4bd]">Capture decisions across Gold, Bitcoin, and Ethereum.</p><p className="mt-2 text-xs text-[#55708c]">{auth.isAuthenticated ? "Synced to your account database" : "Preview mode: saved locally until you sign in"}</p></div>
      <div className="text-left sm:text-right"><div className={`text-2xl font-bold ${total >= 0 ? "text-[#2bd897]" : "text-[#ff6b7a]"}`}>{money(total)}</div><div className="text-xs text-[#8ea4bd]">{trades.length} recorded trades</div></div>
    </div>

    <div className="card p-4 sm:p-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6 lg:items-end">
        <label><span className="text-[11px] text-[#8ea4bd]">Asset</span><select value={form.asset} onChange={event => updateAsset(event.target.value as AssetSymbol)} className="mt-1 w-full rounded-lg border border-[#29445f] bg-[#0b1829] p-2.5"><option value="XAUUSD">XAUUSD · Gold</option><option value="BTCUSD">BTCUSD · Bitcoin</option><option value="ETHUSD">ETHUSD · Ethereum</option></select></label>
        <label><span className="text-[11px] text-[#8ea4bd]">Broker</span><select value={form.broker} onChange={event => setForm(current => ({ ...current, broker: event.target.value as BrokerName }))} className="mt-1 w-full rounded-lg border border-[#29445f] bg-[#0b1829] p-2.5">{brokers.map(broker => <option key={broker}>{broker}</option>)}</select></label>
        <label><span className="text-[11px] text-[#8ea4bd]">Direction</span><select value={form.type} onChange={event => setForm(current => ({ ...current, type: event.target.value as "BUY" | "SELL" }))} className="mt-1 w-full rounded-lg border border-[#29445f] bg-[#0b1829] p-2.5"><option value="BUY">BUY</option><option value="SELL">SELL</option></select></label>
        <label><span className="text-[11px] text-[#8ea4bd]">Entry</span><input type="number" value={form.entry} onChange={event => setForm(current => ({ ...current, entry: Number(event.target.value) }))} className="mt-1 w-full rounded-lg border border-[#29445f] bg-[#0b1829] p-2.5" /></label>
        <label><span className="text-[11px] text-[#8ea4bd]">Exit</span><input type="number" value={form.exit} onChange={event => setForm(current => ({ ...current, exit: Number(event.target.value) }))} className="mt-1 w-full rounded-lg border border-[#29445f] bg-[#0b1829] p-2.5" /></label>
        <label><span className="text-[11px] text-[#8ea4bd]">Lots <span className="text-[#55708c]">min {currentSpec.minLotSize}</span></span><input type="number" min={currentSpec.minLotSize} step={currentSpec.lotStep} value={form.lots} onChange={event => setForm(current => ({ ...current, lots: Number(event.target.value) }))} className="mt-1 w-full rounded-lg border border-[#29445f] bg-[#0b1829] p-2.5" /></label>
      </div>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto]">
        <input placeholder="Notes / setup rationale (optional)" value={form.notes} onChange={event => setForm(current => ({ ...current, notes: event.target.value }))} className="w-full rounded-lg border border-[#29445f] bg-[#0b1829] p-2.5 text-sm" />
        <label><span className="sr-only">Trading fees</span><input aria-label="Trading fees" type="number" min="0" step="0.01" value={form.fees} onChange={event => setForm(current => ({ ...current, fees: Number(event.target.value) }))} className="w-full rounded-lg border border-[#29445f] bg-[#0b1829] p-2.5 text-sm sm:w-36" placeholder="Fees" /></label>
      </div>
      <div className="mt-3 flex flex-col gap-3 rounded-lg border border-[#203651] bg-[#0b1829]/70 p-3 text-xs sm:flex-row sm:items-center sm:justify-between"><span className="text-[#8ea4bd]">Reference: {form.asset} • {form.broker} • multiplier {currentSpec.pnlMultiplier}</span><span className={previewNetPnl >= 0 ? "text-[#2bd897]" : "text-[#ff6b7a]"}>Estimated net P&amp;L: {money(previewNetPnl)}</span></div>
      <button disabled={createMutation.isPending || form.lots < currentSpec.minLotSize} onClick={add} className="mt-3 flex w-full justify-center gap-2 rounded-lg bg-[#e9b949] p-2.5 font-semibold text-[#151007] disabled:opacity-60 sm:w-auto sm:px-5">{createMutation.isPending ? <RefreshCw size={17} className="animate-spin" /> : <Plus size={17} />}{createMutation.isPending ? "Saving…" : "Add trade"}</button>
      {createMutation.error && <p className="mt-2 text-xs text-[#ff6b7a]">Could not save this trade. Please try again.</p>}
      {deleteMutation.error && <p className="mt-2 text-xs text-[#ff6b7a]">Could not delete this trade. Please try again.</p>}
    </div>

    <div className="card overflow-hidden"><div className="overflow-x-auto"><table className="w-full min-w-[1120px] text-sm"><thead className="bg-[#0b1829] text-xs uppercase text-[#8ea4bd]"><tr>{["Date", "Asset", "Broker", "Type", "Entry", "Exit", "Lots", "Gross P&L", "Fees", "Net P&L", "Status", "Notes", ""].map((heading, index) => <th key={index} className="p-4 text-left font-medium">{heading}</th>)}</tr></thead><tbody>{journalQuery.isLoading && auth.isAuthenticated ? <tr><td colSpan={13} className="p-12 text-center text-[#8ea4bd]">Loading your journal…</td></tr> : trades.length === 0 ? <tr><td colSpan={13} className="p-12 text-center text-[#8ea4bd]">No trades yet. Add your first multi-asset trade above.</td></tr> : trades.map(trade => <tr key={trade.id} className="border-t border-[#203651] hover:bg-[#122b42]/50"><td className="p-4">{trade.date}</td><td className="p-4 font-medium">{trade.asset ?? normalizeAsset(trade.pair)}</td><td className="p-4 text-[#8ea4bd]">{trade.broker ?? "Custom Broker"}</td><td className="p-4"><span className={trade.type === "BUY" ? "text-[#2bd897]" : "text-[#ff6b7a]"}>{trade.type}</span></td><td className="p-4">{trade.entry.toFixed(2)}</td><td className="p-4">{trade.exit.toFixed(2)}</td><td className="p-4">{trade.lots.toFixed(2)}</td><td className={`p-4 font-semibold ${trade.pnl >= 0 ? "text-[#2bd897]" : "text-[#ff6b7a]"}`}>{money(trade.pnl)}</td><td className="p-4 text-[#8ea4bd]">{money(trade.fees ?? 0)}</td><td className={`p-4 font-semibold ${(trade.netPnl ?? trade.pnl) >= 0 ? "text-[#2bd897]" : "text-[#ff6b7a]"}`}>{money(trade.netPnl ?? trade.pnl)}</td><td className="p-4 text-xs">{trade.status.replace("_", " ")}</td><td className="max-w-[180px] truncate p-4 text-[#8ea4bd]">{trade.notes}</td><td className="p-4"><button aria-label={`Delete trade ${trade.id}`} onClick={() => remove(trade.id)} className="text-[#8ea4bd] hover:text-[#ff6b7a]"><Trash2 size={16} /></button></td></tr>)}</tbody></table></div></div>
    </div>;
}
