import { loadAccountSettings, loadContractSpecs, loadMonthlyPerformance, loadTrades, saveAccountSettings, saveContractSpec, saveMonthlyPerformance, saveTrades, type Trade } from "./trading";

const BACKUP_VERSION = 1;
const MONTHLY_KEY = /^xauusd-monthly-(\d{4})$/;

export type AurumBackup = {
  app: "AURUM.BI";
  version: number;
  exportedAt: string;
  trades: Trade[];
  monthly: Record<string, unknown>;
  accountSettings: ReturnType<typeof loadAccountSettings>;
  contractSpecs: ReturnType<typeof loadContractSpecs>;
};

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try { return JSON.parse(raw) as T; } catch { return fallback; }
}

export function createBackup(): AurumBackup {
  const monthly: Record<string, unknown> = {};
  if (typeof localStorage !== "undefined") {
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (key && MONTHLY_KEY.test(key)) monthly[key] = safeParse(localStorage.getItem(key), []);
    }
  }
  return { app: "AURUM.BI", version: BACKUP_VERSION, exportedAt: new Date().toISOString(), trades: loadTrades(), monthly, accountSettings: loadAccountSettings(), contractSpecs: loadContractSpecs() };
}

export function downloadJsonBackup() {
  const blob = new Blob([JSON.stringify(createBackup(), null, 2)], { type: "application/json" });
  downloadBlob(blob, `aurum-bi-backup-${new Date().toISOString().slice(0, 10)}.json`);
}

export function downloadTradesCsv() {
  const columns = ["date", "asset", "broker", "type", "entry", "exit", "lots", "grossPnl", "fees", "netPnl", "status", "notes"];
  const escape = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;
  const rows = loadTrades().map(trade => [trade.date, trade.asset ?? trade.pair, trade.broker, trade.type, trade.entry, trade.exit, trade.lots, trade.pnl, trade.fees ?? 0, trade.netPnl ?? trade.pnl - (trade.fees ?? 0), trade.status, trade.notes].map(escape).join(","));
  downloadBlob(new Blob([[columns.join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8" }), `aurum-bi-trades-${new Date().toISOString().slice(0, 10)}.csv`);
}

export function restoreBackup(input: unknown): { trades: number; monthly: number } {
  if (!input || typeof input !== "object") throw new Error("Backup file is not a valid object.");
  const backup = input as Partial<AurumBackup>;
  if (backup.app !== "AURUM.BI" || backup.version !== BACKUP_VERSION || !Array.isArray(backup.trades)) throw new Error("Unsupported or invalid AURUM.BI backup.");
  saveTrades(backup.trades);
  if (backup.accountSettings && typeof backup.accountSettings === "object") saveAccountSettings(backup.accountSettings);
  if (Array.isArray(backup.contractSpecs)) backup.contractSpecs.forEach(spec => saveContractSpec(spec));
  let monthlyCount = 0;
  if (backup.monthly && typeof backup.monthly === "object") Object.entries(backup.monthly).forEach(([key, value]) => { if (MONTHLY_KEY.test(key) && Array.isArray(value)) { localStorage.setItem(key, JSON.stringify(value)); monthlyCount += 1; } });
  return { trades: backup.trades.length, monthly: monthlyCount };
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a"); anchor.href = url; anchor.download = filename; anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
