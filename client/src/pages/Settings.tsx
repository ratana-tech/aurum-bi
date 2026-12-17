import { useEffect, useState } from "react";
import { Save, Settings2 } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import { getContractSpec, loadAccountSettings, loadContractSpecs, money, saveAccountSettings, saveContractSpec, type AccountSettings, type AssetSymbol, type BrokerName, type ContractSpec } from "@/lib/trading";
import { trpc } from "@/lib/trpc";
import { DataManagement } from "@/components/DataManagement";

export default function Settings() {
  const auth = useAuth();
  const [settings, setSettings] = useState<AccountSettings>(loadAccountSettings);
  const query = trpc.trading.settings.get.useQuery(undefined, {
    enabled: auth.isAuthenticated,
    retry: false,
  });
  const saveMutation = trpc.trading.settings.save.useMutation();
  const [selectedAsset, setSelectedAsset] = useState<AssetSymbol>("XAUUSD");
  const [selectedBroker, setSelectedBroker] = useState<BrokerName>("Custom Broker");
  const [localContracts, setLocalContracts] = useState<ContractSpec[]>(loadContractSpecs);
  const [contract, setContract] = useState<ContractSpec>(() => getContractSpec("XAUUSD", "Custom Broker"));
  const contractQuery = trpc.trading.contracts.list.useQuery(undefined, { enabled: auth.isAuthenticated, retry: false });
  const contractMutation = trpc.trading.contracts.upsert.useMutation();

  useEffect(() => {
    if (auth.isAuthenticated && query.data) {
      setSettings({ accountBalance: Number(query.data.accountBalance), leverage: Number(query.data.leverage), currency: query.data.currency });
    }
  }, [auth.isAuthenticated, query.data]);

  useEffect(() => {
    const remote = contractQuery.data?.find(item => item.asset === selectedAsset && item.broker === selectedBroker);
    const next = remote ? { asset: selectedAsset, broker: selectedBroker, minLotSize: Number(remote.minLotSize), lotStep: Number(remote.lotStep), contractSize: Number(remote.contractSize), tickSize: Number(remote.tickSize), tickValue: Number(remote.tickValue), pnlMultiplier: Number(remote.pnlMultiplier), accountCurrency: remote.accountCurrency, source: "user-configured" as const } : getContractSpec(selectedAsset, selectedBroker, localContracts);
    setContract(next);
  }, [contractQuery.data, localContracts, selectedAsset, selectedBroker]);

  const save = () => {
    if (auth.isAuthenticated) {
      saveMutation.mutate({ accountBalance: Number(settings.accountBalance), leverage: Number(settings.leverage) });
    } else {
      saveAccountSettings(settings);
    }
  };

  const saveContract = () => {
    if (auth.isAuthenticated) contractMutation.mutate(contract);
    else { saveContractSpec(contract); setLocalContracts(current => [...current.filter(item => !(item.asset === contract.asset && item.broker === contract.broker)), contract]); }
  };

  return (
    <div className="max-w-4xl space-y-5">
      <div className="card p-6 grid-bg">
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-xl bg-[#e9b949]/15 text-[#e9b949] grid place-items-center"><Settings2 /></span>
          <div>
            <h2 className="text-xl font-semibold">Account Settings</h2>
            <p className="text-sm text-[#8ea4bd] mt-1">Set the account values used across your XAUUSD calculators.</p>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1.1fr_.9fr] gap-5">
        <div className="card p-6 space-y-5">
          <label className="block">
            <span className="text-xs text-[#8ea4bd] uppercase tracking-wider">Account balance (USD)</span>
            <input type="number" min="1" step="0.01" value={settings.accountBalance} onChange={event => setSettings(current => ({ ...current, accountBalance: Number(event.target.value) }))} className="mt-2 w-full bg-[#0b1829] border border-[#29445f] rounded-lg px-3 py-3 outline-none focus:border-[#35c8e4]" />
          </label>
          <label className="block">
            <span className="text-xs text-[#8ea4bd] uppercase tracking-wider">Leverage (1:X)</span>
            <input type="number" min="1" max="5000" step="1" value={settings.leverage} onChange={event => setSettings(current => ({ ...current, leverage: Number(event.target.value) }))} className="mt-2 w-full bg-[#0b1829] border border-[#29445f] rounded-lg px-3 py-3 outline-none focus:border-[#35c8e4]" />
          </label>
          <button disabled={saveMutation.isPending} onClick={save} className="bg-[#e9b949] text-[#151007] rounded-lg px-4 py-3 font-semibold flex items-center justify-center gap-2 disabled:opacity-60">
            <Save size={17} />
            {saveMutation.isPending ? "Saving…" : "Save account settings"}
          </button>
          {saveMutation.isSuccess && <p className="text-xs text-[#2bd897]">Settings saved to your account database.</p>}
          {saveMutation.error && <p className="text-xs text-[#ff6b7a]">Could not save settings. Please try again.</p>}
          {!auth.isAuthenticated && <p className="text-xs text-[#8ea4bd]">Preview mode: these values are saved in this browser. Sign in to sync them across sessions.</p>}
        </div>

        <div className="card p-6">
          <div className="text-xs uppercase tracking-wider text-[#8ea4bd]">Current risk base</div>
          <div className="text-4xl font-bold text-[#e9b949] mt-2">{money(Number(settings.accountBalance))}</div>
          <div className="text-sm text-[#8ea4bd] mt-2">Leverage 1:{settings.leverage}</div>
          <div className="border-t border-[#203651] my-6" />
          <div className="rounded-lg bg-[#122b42] p-4 text-sm text-[#b7d3e4]">
            <b className="text-white">ការពន្យល់ជាភាសាខ្មែរ</b>
            <p className="mt-1 text-xs leading-5">សមតុល្យ balance នេះត្រូវបានប្រើជាមូលដ្ឋានសម្រាប់ Risk Calculator និងការគណនា lot size។ Leverage ជួយគណនាតម្លៃ margin ដែលត្រូវការ ប៉ុន្តែមិនគួរបង្កើនហានិភ័យក្នុងមួយ trade ទេ។</p>
          </div>
        </div>
      </div>

      <div className="card p-4 sm:p-6">
        <div className="mb-4"><h3 className="text-lg font-semibold">Broker contract specifications</h3><p className="mt-1 text-sm text-[#8ea4bd]">Configure independent assumptions per asset and broker. These are not presented as universal broker guarantees.</p></div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-xs uppercase tracking-wider text-[#8ea4bd]">Asset<select value={selectedAsset} onChange={event => setSelectedAsset(event.target.value as AssetSymbol)} className="mt-2 block w-full rounded-lg border border-[#29445f] bg-[#0b1829] p-3 text-sm normal-case"><option>XAUUSD</option><option>BTCUSD</option><option>ETHUSD</option></select></label>
          <label className="text-xs uppercase tracking-wider text-[#8ea4bd]">Broker<select value={selectedBroker} onChange={event => setSelectedBroker(event.target.value as BrokerName)} className="mt-2 block w-full rounded-lg border border-[#29445f] bg-[#0b1829] p-3 text-sm normal-case"><option>Exness</option><option>Investizo</option><option>Custom Broker</option></select></label>
          {([["minLotSize", "Minimum lot"], ["lotStep", "Lot step"], ["contractSize", "Contract size"], ["tickSize", "Tick size"], ["tickValue", "Tick value"], ["pnlMultiplier", "P/L multiplier"]] as const).map(([key, label]) => <label key={key} className="text-xs uppercase tracking-wider text-[#8ea4bd]">{label}<input type="number" min="0.000001" step="any" value={contract[key]} onChange={event => setContract(current => ({ ...current, [key]: Number(event.target.value), source: "user-configured" }))} className="mt-2 block w-full rounded-lg border border-[#29445f] bg-[#0b1829] p-3 text-sm normal-case outline-none focus:border-[#35c8e4]" /></label>)}
          <label className="text-xs uppercase tracking-wider text-[#8ea4bd]">Currency<input value={contract.accountCurrency} onChange={event => setContract(current => ({ ...current, accountCurrency: event.target.value.toUpperCase(), source: "user-configured" }))} className="mt-2 block w-full rounded-lg border border-[#29445f] bg-[#0b1829] p-3 text-sm normal-case outline-none focus:border-[#35c8e4]" /></label>
        </div>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center"><button disabled={contractMutation.isPending} onClick={saveContract} className="rounded-lg bg-[#e9b949] px-4 py-3 font-semibold text-[#151007] disabled:opacity-60">{contractMutation.isPending ? "Saving…" : "Save contract specification"}</button><span className="text-xs text-[#8ea4bd]">Reference defaults are XAUUSD ×100, BTCUSD ×1, ETHUSD ×1.</span></div>
      </div>
      <DataManagement />
    </div>
  );
}
