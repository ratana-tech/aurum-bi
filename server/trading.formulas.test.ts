import { describe, expect, it } from "vitest";
import { calculateAssetPnl, DEFAULT_CONTRACT_SPECS, netPnl, validateLotSize } from "../client/src/lib/trading";

const lotSize = (balance: number, riskPercent: number, stopLossPips: number) =>
  (balance * (riskPercent / 100)) / (stopLossPips * 1);
const profitLoss = (entry: number, exit: number, lots: number, direction: 1 | -1) =>
  (exit - entry) * lots * 100 * direction;
const notionalValue = (lots: number, goldPrice: number, contractSize: number) =>
  lots * goldPrice * contractSize;

describe("XAUUSD calculator formulas", () => {
  it("calculates amount at risk and lot size from the Excel baseline", () => {
    expect(10000 * (2 / 100)).toBe(200);
    expect(lotSize(10000, 2, 50)).toBe(4);
  });

  it("calculates buy and sell P&L using direction", () => {
    expect(profitLoss(2400, 2410, 0.1, 1)).toBe(100);
    expect(profitLoss(2400, 2410, 0.1, -1)).toBe(-100);
  });

  it("calculates notional exposure and required margin", () => {
    const notional = notionalValue(0.1, 2400, 100);
    expect(notional).toBe(24000);
    expect(notional / 1000).toBe(24);
  });

  it("projects compounding with a fixed percentage risk", () => {
    expect(10000 * Math.pow(1.02, 2)).toBeCloseTo(10404, 8);
  });
});

describe("multi-asset reference formulas", () => {
  it("calculates BTCUSD at $1 per 0.01 lot and 100 price units", () => {
    expect(calculateAssetPnl("BTCUSD", 90000, 90100, 0.01, 1)).toBe(1);
    expect(calculateAssetPnl("BTCUSD", 90000, 90100, 0.02, 1)).toBe(2);
  });

  it("calculates ETHUSD proportionally from a 0.1 minimum lot", () => {
    expect(calculateAssetPnl("ETHUSD", 3000, 3001, 0.1, 1)).toBeCloseTo(0.1, 8);
    expect(calculateAssetPnl("ETHUSD", 3000, 3001, 1, 1)).toBe(1);
    expect(validateLotSize(0.1, DEFAULT_CONTRACT_SPECS.ETHUSD)).toBe(true);
    expect(validateLotSize(0.05, DEFAULT_CONTRACT_SPECS.ETHUSD)).toBe(false);
  });

  it("supports sell direction, fees, and the unchanged XAUUSD multiplier", () => {
    expect(calculateAssetPnl("BTCUSD", 90100, 90000, 0.01, -1)).toBe(1);
    expect(calculateAssetPnl("XAUUSD", 2400, 2410, 0.1, 1)).toBe(100);
    expect(netPnl(100, 2.5)).toBe(97.5);
  });
});
