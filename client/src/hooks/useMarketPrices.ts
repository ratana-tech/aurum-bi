import { useEffect, useMemo, useState } from "react";
import { useGoldPrice } from "@/hooks/useGoldPrice";
import type { AssetSymbol } from "@/lib/trading";

export type MarketFeedStatus = "connecting" | "live" | "fallback" | "reconnecting" | "offline";
export type MarketQuote = {
  asset: AssetSymbol;
  price: number | null;
  previousPrice: number | null;
  change: number | null;
  changePercent: number | null;
  status: MarketFeedStatus;
  updatedAt: number | null;
  source: string;
};

type BinanceTicker = { s?: string; c?: string; o?: string; p?: string; P?: string; E?: number };
const CRYPTO_ASSETS = ["BTCUSD", "ETHUSD"] as const;
const restUrls = { BTCUSD: "https://api.binance.com/api/v3/ticker/24hr?symbol=BTCUSDT", ETHUSD: "https://api.binance.com/api/v3/ticker/24hr?symbol=ETHUSDT" };
const symbolByAsset = { BTCUSD: "BTCUSDT", ETHUSD: "ETHUSDT" } as const;

function initialCryptoQuote(asset: (typeof CRYPTO_ASSETS)[number]): MarketQuote {
  return { asset, price: null, previousPrice: null, change: null, changePercent: null, status: "connecting", updatedAt: null, source: `${asset.replace("USD", "")}USDT via Binance` };
}

function getGoldMarketStatus(now = new Date()) {
  const hour = now.getUTCHours() + now.getUTCMinutes() / 60;
  const day = now.getUTCDay();
  const closed = day === 6 || (day === 0 && hour < 22) || (day === 5 && hour >= 22) || (hour >= 22 && hour < 23);
  return { open: !closed, nextOpen: closed ? "Next indicative open: Sunday 22:00 UTC" : "Indicative OTC schedule" };
}

function formatTime(timestamp: number | null, timeZone: string) {
  if (!timestamp) return "—";
  return new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).format(timestamp);
}

export function useMarketPrices() {
  const gold = useGoldPrice();
  const [crypto, setCrypto] = useState<Record<(typeof CRYPTO_ASSETS)[number], MarketQuote>>({ BTCUSD: initialCryptoQuote("BTCUSD"), ETHUSD: initialCryptoQuote("ETHUSD") });

  useEffect(() => {
    let disposed = false;
    let socket: WebSocket | null = null;
    const fallbackTimers: ReturnType<typeof setInterval>[] = [];
    const applyTicker = (asset: (typeof CRYPTO_ASSETS)[number], data: BinanceTicker, status: MarketFeedStatus, source = `${asset.replace("USD", "")}USDT via Binance`) => {
      const price = Number(data.c);
      const open = Number(data.o);
      if (!Number.isFinite(price) || price <= 0 || disposed) return;
      setCrypto(current => ({ ...current, [asset]: { asset, price, previousPrice: Number.isFinite(open) ? open : current[asset].previousPrice, change: Number.isFinite(Number(data.p)) ? Number(data.p) : price - (Number.isFinite(open) ? open : price), changePercent: Number.isFinite(Number(data.P)) ? Number(data.P) : (Number.isFinite(open) && open > 0 ? (price - open) / open * 100 : null), status, updatedAt: data.E ?? Date.now(), source } }));
    };
    const fetchFallback = async (asset: (typeof CRYPTO_ASSETS)[number]) => {
      try {
        const response = await fetch(restUrls[asset], { headers: { Accept: "application/json" } });
        if (!response.ok) throw new Error(`Market quote failed: ${response.status}`);
        applyTicker(asset, await response.json() as BinanceTicker, "fallback");
      } catch {
        if (!disposed) setCrypto(current => ({ ...current, [asset]: { ...current[asset], status: "offline" } }));
      }
    };
    void Promise.all(CRYPTO_ASSETS.map(fetchFallback));
    CRYPTO_ASSETS.forEach(asset => fallbackTimers.push(setInterval(() => void fetchFallback(asset), 15000)));
    if (typeof WebSocket !== "undefined") {
      try {
        socket = new WebSocket("wss://stream.binance.com:9443/stream?streams=btcusdt@ticker/ethusdt@ticker");
        socket.onopen = () => setCrypto(current => ({ BTCUSD: { ...current.BTCUSD, status: current.BTCUSD.price ? "reconnecting" : "connecting" }, ETHUSD: { ...current.ETHUSD, status: current.ETHUSD.price ? "reconnecting" : "connecting" } }));
        socket.onmessage = event => {
          try {
            const payload = JSON.parse(event.data) as { data?: BinanceTicker };
            const ticker = payload.data;
            const asset = ticker?.s === symbolByAsset.BTCUSD ? "BTCUSD" : ticker?.s === symbolByAsset.ETHUSD ? "ETHUSD" : null;
            if (asset && ticker) applyTicker(asset, ticker, "live");
          } catch { /* Keep the stream alive on malformed messages. */ }
        };
        socket.onerror = () => setCrypto(current => ({ BTCUSD: { ...current.BTCUSD, status: "fallback" }, ETHUSD: { ...current.ETHUSD, status: "fallback" } }));
        socket.onclose = () => { if (!disposed) setCrypto(current => ({ BTCUSD: { ...current.BTCUSD, status: current.BTCUSD.price ? "fallback" : "reconnecting" }, ETHUSD: { ...current.ETHUSD, status: current.ETHUSD.price ? "fallback" : "reconnecting" } })); };
      } catch {
        setCrypto(current => ({ BTCUSD: { ...current.BTCUSD, status: "fallback" }, ETHUSD: { ...current.ETHUSD, status: "fallback" } }));
      }
    }
    return () => { disposed = true; socket?.close(); fallbackTimers.forEach(clearInterval); };
  }, []);

  const goldMarket = getGoldMarketStatus();
  const quotes: Record<AssetSymbol, MarketQuote> = useMemo(() => ({
    BTCUSD: crypto.BTCUSD,
    ETHUSD: crypto.ETHUSD,
    XAUUSD: { asset: "XAUUSD", price: gold.price, previousPrice: gold.price !== null && gold.changePercent !== null ? gold.price / (1 + gold.changePercent / 100) : null, change: gold.price !== null && gold.changePercent !== null ? gold.price - gold.price / (1 + gold.changePercent / 100) : null, changePercent: gold.changePercent, status: gold.status === "idle" || gold.status === "connecting" ? "connecting" : gold.status, updatedAt: gold.updatedAt, source: "PAXGUSDT via Binance (tokenized-gold proxy)" },
  }), [crypto, gold]);

  return { quotes, clock: { cambodia: formatTime(Date.now(), "Asia/Phnom_Penh"), utc: formatTime(Date.now(), "UTC") }, goldMarket };
}
