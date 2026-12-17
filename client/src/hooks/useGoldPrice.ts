import { useSyncExternalStore } from "react";

export type GoldFeedStatus = "idle" | "connecting" | "live" | "reconnecting" | "fallback" | "offline";

export type GoldPriceSnapshot = {
  price: number | null;
  changePercent: number | null;
  updatedAt: number | null;
  status: GoldFeedStatus;
  source: "PAXGUSDT";
};

type BinanceTickerMessage = {
  e?: string;
  E?: number;
  s?: string;
  P?: string;
  c?: string;
};

type BinanceRestTicker = {
  symbol?: string;
  lastPrice?: string;
  priceChangePercent?: string;
};

const STREAM_URL = "wss://stream.binance.com:9443/ws/paxgusdt@ticker";
const REST_URL = "https://api.binance.com/api/v3/ticker/24hr?symbol=PAXGUSDT";
const RECONNECT_DELAY_MS = 5000;
const FALLBACK_POLL_MS = 15000;
const LIVE_MESSAGE_MAX_AGE_MS = 20000;

let snapshot: GoldPriceSnapshot = {
  price: null,
  changePercent: null,
  updatedAt: null,
  status: "idle",
  source: "PAXGUSDT",
};
let socket: WebSocket | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
let fallbackTimer: ReturnType<typeof setInterval> | null = null;
let listeners = new Set<() => void>();
let lastWebSocketMessageAt = 0;

function emit(next: Partial<GoldPriceSnapshot>) {
  snapshot = { ...snapshot, ...next };
  listeners.forEach(listener => listener());
}

function clearReconnectTimer() {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
}

function clearFallbackTimer() {
  if (fallbackTimer) {
    clearInterval(fallbackTimer);
    fallbackTimer = null;
  }
}

async function fetchFallbackQuote() {
  if (Date.now() - lastWebSocketMessageAt < LIVE_MESSAGE_MAX_AGE_MS) return;
  try {
    const response = await fetch(REST_URL, { headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error(`Gold quote request failed (${response.status})`);
    const data = await response.json() as BinanceRestTicker;
    const price = Number(data.lastPrice);
    if (data.symbol !== "PAXGUSDT" || !Number.isFinite(price) || price <= 0) throw new Error("Invalid gold quote");
    emit({
      price,
      changePercent: Number.isFinite(Number(data.priceChangePercent)) ? Number(data.priceChangePercent) : null,
      updatedAt: Date.now(),
      status: "fallback",
    });
  } catch {
    if (snapshot.price === null) emit({ status: "offline" });
  }
}

function startFallbackPolling() {
  if (fallbackTimer) return;
  void fetchFallbackQuote();
  fallbackTimer = setInterval(() => void fetchFallbackQuote(), FALLBACK_POLL_MS);
}

function scheduleReconnect() {
  clearReconnectTimer();
  if (listeners.size === 0) return;
  reconnectTimer = setTimeout(connect, RECONNECT_DELAY_MS);
}

function connect() {
  if (listeners.size === 0) return;
  if (typeof WebSocket === "undefined") {
    emit({ status: "offline" });
    return;
  }
  if (socket?.readyState === WebSocket.OPEN || socket?.readyState === WebSocket.CONNECTING) return;

  emit({ status: snapshot.price === null ? "connecting" : "reconnecting" });
  const nextSocket = new WebSocket(STREAM_URL);
  socket = nextSocket;

  nextSocket.onopen = () => emit({ status: "live" });
  nextSocket.onmessage = event => {
    try {
      const data = JSON.parse(event.data) as BinanceTickerMessage;
      const price = Number(data.c);
      if (data.s !== "PAXGUSDT" || !Number.isFinite(price) || price <= 0) return;
      lastWebSocketMessageAt = Date.now();
      emit({
        price,
        changePercent: Number.isFinite(Number(data.P)) ? Number(data.P) : null,
        updatedAt: data.E ?? Date.now(),
        status: "live",
      });
    } catch {
      // Ignore malformed feed messages and keep the stream alive.
    }
  };
  nextSocket.onerror = () => emit({ status: snapshot.price === null ? "offline" : "fallback" });
  nextSocket.onclose = () => {
    if (socket === nextSocket) socket = null;
    if (listeners.size > 0) {
      emit({ status: snapshot.price === null ? "reconnecting" : "fallback" });
      scheduleReconnect();
    }
  };
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    startFallbackPolling();
    connect();
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      clearReconnectTimer();
      clearFallbackTimer();
      socket?.close();
      socket = null;
      snapshot = { ...snapshot, status: "idle" };
    }
  };
}

function getSnapshot() {
  return snapshot;
}

export function useGoldPrice(): GoldPriceSnapshot {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
