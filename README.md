# AURUM.BI — Multi-Asset Trading Intelligence

AURUM.BI is a dark FinTech trading dashboard and journal for XAUUSD, BTCUSD, and ETHUSD. It preserves the original XAUUSD calculators and journal behavior while adding broker-aware contract specifications, market monitoring, risk tools, performance views, and responsive layouts.

## Features

- Asset-aware P/L calculations for XAUUSD, BTCUSD, and ETHUSD.
- Editable contract assumptions for Exness, Investizo, and Custom Broker.
- Browser-local journal persistence when unauthenticated, with CSV export and JSON backup/restore.
- Optional server-backed account/journal/settings persistence through the existing tRPC + MySQL stack.
- Public market feeds: BTCUSDT and ETHUSDT from Binance; PAXGUSDT as a transparent tokenized-gold proxy for gold monitoring.
- Cambodia time (UTC+7) and UTC timestamps.
- Responsive navigation, tables, forms, charts, loading/empty/error states, and accessible labels.

## Local development

Requirements: Node.js 22+, pnpm 10+, and (for server-backed mode) the project environment variables used by the existing Manus server.

```bash
pnpm install
pnpm run check
pnpm test
pnpm run build
pnpm dev
```

The normal build includes the Vite client and the existing server bundle. Never commit `.env`, database credentials, OAuth secrets, or API keys.

## GitHub Pages

The included `.github/workflows/deploy-pages.yml` builds and deploys the client automatically from `main`. In the repository's GitHub settings, enable **Pages → GitHub Actions**. The free URL is:

`https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/`

The workflow sets `VITE_BASE_PATH` automatically and creates a `404.html` SPA fallback. The final repository owner/name must be substituted in `client/public/robots.txt` and `client/public/sitemap.xml` before publishing.

GitHub Pages is static hosting. It cannot run this project's Node server, `/api/trpc`, authentication callbacks, MySQL/Drizzle database, or server-side protected queries. In Pages mode, public market feeds and browser-local calculations/journal storage work, but data is stored only in that browser/device. Users should download the JSON backup before clearing site data or changing devices. Use the existing server deployment for shared, authenticated, database-backed persistence.

GitHub Pages provides a free `github.io` subdomain. A custom `.com` domain is not included: it requires separate domain registration and DNS configuration, followed by adding the domain in repository Pages settings.

## Data safety

The Settings page provides:

- CSV export for trade history.
- JSON backup containing locally saved trades, monthly data, account settings, and contract specifications.
- Validated JSON restore that rejects unsupported/corrupted files before writing.

Restore affects browser-local data only; it does not delete server database rows. Existing database migrations are additive and must not be replaced with a destructive reset.

## Market-data disclaimer

Market cards are monitoring references, not broker execution quotes. BTCUSD and ETHUSD use USDT-pair market data. Gold uses PAXGUSDT as a tokenized-gold proxy where an exact broker XAUUSD quote is not available. Prices, spreads, holiday schedules, and CFD contract specifications can differ by broker. Verify symbol specifications with your broker before trading.

## Deployment checklist

1. Create or select the user's GitHub repository; do not replace the existing Manus artifact remote without an explicit repository target.
2. Review `client/public/robots.txt` and `client/public/sitemap.xml` with the final URL.
3. Push `main` and verify the Actions run succeeds.
4. Open the published `github.io` URL, test direct navigation and refresh on `/dashboard`, and verify market-feed fallback behavior.
5. Do not describe deployment as complete until the public URL has been opened and verified.

No LICENSE file is included because licensing requires the repository owner's approval.
