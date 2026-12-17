export type AssetSymbol = "XAUUSD" | "BTCUSD" | "ETHUSD";
export type BrokerName = "Exness" | "Investizo" | "Custom Broker";
export type TradeDirection = "BUY" | "SELL";
export type TradeStatus = "WIN" | "LOSS" | "BREAK_EVEN" | "OPEN";

export type ContractSpec = {
  asset: AssetSymbol;
  broker: BrokerName;
  minLotSize: number;
  lotStep: number;
  contractSize: number;
  tickSize: number;
  tickValue: number;
  pnlMultiplier: number;
  accountCurrency: string;
  source: "reference" | "user-configured";
};

/**
 * Reference assumptions requested for the first multi-asset release.
 * Broker specifications are intentionally editable because CFD contract
 * details can differ by account type and must not be presented as verified.
 */
export const DEFAULT_CONTRACT_SPECS: Record<AssetSymbol, ContractSpec> = {
  XAUUSD: { asset: "XAUUSD", broker: "Custom Broker", minLotSize: 0.01, lotStep: 0.01, contractSize: 100, tickSize: 0.01, tickValue: 1, pnlMultiplier: 100, accountCurrency: "USD", source: "reference" },
  BTCUSD: { asset: "BTCUSD", broker: "Custom Broker", minLotSize: 0.01, lotStep: 0.01, contractSize: 1, tickSize: 1, tickValue: 0.01, pnlMultiplier: 1, accountCurrency: "USD", source: "reference" },
  ETHUSD: { asset: "ETHUSD", broker: "Custom Broker", minLotSize: 0.1, lotStep: 0.1, contractSize: 1, tickSize: 1, tickValue: 1, pnlMultiplier: 1, accountCurrency: "USD", source: "reference" },
};

const brokerStorageKey = "multi-asset-contract-specs";

export type Trade = {
  id: string | number;
  date: string;
  pair: AssetSymbol | string;
  asset?: AssetSymbol;
  broker?: BrokerName | string;
  type: TradeDirection;
  entry: number;
  sl: number;
  tp: number;
  exit: number;
  lots: number;
  pnl: number;
  fees?: number;
  netPnl?: number;
  status: TradeStatus;
  notes: string;
};

export type MonthlyValue = { month: number; label: string; pnl: number };
export type AccountSettings = { accountBalance: number; leverage: number; currency?: string };
export type MarketAsset = AssetSymbol;

export const initialTrades: Trade[] = [];

function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") ?? fallback;
  } catch {
    return fallback;
  }
}

export function loadTrades(): Trade[] {
  return read<Trade[]>("xauusd-trades", []).map(normalizeTrade);
}

export function saveTrades(value: Trade[]) {
  localStorage.setItem("xauusd-trades", JSON.stringify(value));
}

export function loadMonthlyPerformance(year: number): MonthlyValue[] {
  return read<MonthlyValue[]>(`xauusd-monthly-${year}`, []);
}

export function saveMonthlyPerformance(year: number, value: MonthlyValue[]) {
  localStorage.setItem(`xauusd-monthly-${year}`, JSON.stringify(value));
}

export function loadAccountSettings(): AccountSettings {
  return read<AccountSettings>("xauusd-account-settings", { accountBalance: 10000, leverage: 1000, currency: "USD" });
}

export function saveAccountSettings(value: AccountSettings) {
  localStorage.setItem("xauusd-account-settings", JSON.stringify(value));
}

export function loadContractSpecs(): ContractSpec[] {
  const stored = read<Partial<ContractSpec>[]>(brokerStorageKey, []);
  return (Object.keys(DEFAULT_CONTRACT_SPECS) as AssetSymbol[]).flatMap(asset => {
    const defaults = DEFAULT_CONTRACT_SPECS[asset];
    const custom = stored.find(item => item.asset === asset && item.broker === "Custom Broker");
    return [{ ...defaults, ...custom, asset, broker: "Custom Broker" as const, source: custom ? "user-configured" as const : defaults.source }];
  });
}

export function saveContractSpec(spec: ContractSpec) {
  const current = read<ContractSpec[]>(brokerStorageKey, []);
  const next = current.filter(item => !(item.asset === spec.asset && item.broker === spec.broker));
  localStorage.setItem(brokerStorageKey, JSON.stringify([...next, spec]));
}

export function getContractSpec(asset: AssetSymbol, broker: BrokerName | string = "Custom Broker", overrides?: ContractSpec[]): ContractSpec {
  const configured = overrides?.find(item => item.asset === asset && item.broker === broker) ?? loadContractSpecs().find(item => item.asset === asset && item.broker === broker);
  return configured ?? { ...DEFAULT_CONTRACT_SPECS[asset], broker: broker as BrokerName };
}

export function normalizeAsset(value: string | null | undefined): AssetSymbol {
  return value === "BTCUSD" || value === "ETHUSD" ? value : "XAUUSD";
}

export function normalizeTrade(trade: Trade): Trade {
  const asset = normalizeAsset(trade.asset ?? trade.pair);
  const fees = Number(trade.fees ?? 0);
  const gross = Number.isFinite(trade.pnl) ? trade.pnl : 0;
  return { ...trade, pair: asset, asset, broker: trade.broker ?? "Custom Broker", fees, netPnl: Number(trade.netPnl ?? gross - fees) };
}

export function validateLotSize(lots: number, spec: ContractSpec): boolean {
  if (!Number.isFinite(lots) || lots < spec.minLotSize) return false;
  const steps = (lots - spec.minLotSize) / spec.lotStep;
  return Math.abs(steps - Math.round(steps)) < 1e-8;
}

export function calculateAssetPnl(asset: AssetSymbol, entry: number, exit: number, lots: number, direction: 1 | -1, spec = getContractSpec(asset)): number {
  if (![entry, exit, lots, direction].every(Number.isFinite) || lots < 0) return 0;
  return (exit - entry) * lots * spec.pnlMultiplier * direction;
}

/** Existing XAUUSD formula retained as a stable compatibility helper. */
export function pnl(entry: number, exit: number, lots: number, direction: number) {
  return calculateAssetPnl("XAUUSD", entry, exit, lots, direction === -1 ? -1 : 1);
}

export function netPnl(grossPnl: number, fees = 0) {
  return grossPnl - Math.max(0, Number.isFinite(fees) ? fees : 0);
}

export function money(value: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(value);
}

export function pct(value: number) {
  return `${value.toFixed(2)}%`;
}
