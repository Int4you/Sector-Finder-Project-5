import type { AssetDrilldownRole, BasketDefinition, PricePoint } from "@/lib/types";
import { average, pctChange, weightedAverage } from "@/lib/math";
import { calculateAssetMetrics, type RawAssetMetrics } from "@/lib/scoring";

const STOOQ_BASE_URL = "https://stooq.com/q/d/l/";
const COINGECKO_BASE_URL = "https://api.coingecko.com/api/v3";
const BINANCE_BASE_URL = "https://api.binance.com/api/v3";
const REQUEST_TIMEOUT_MS = 8500;
const MARKET_HISTORY_CACHE_TTL_MS = 5 * 60 * 1000;
const COINGECKO_CACHE_TTL_MS = 90 * 1000;
const COINGECKO_REQUEST_SPACING_MS = 1250;
const MAX_NETWORK_REQUESTS = 8;
const ETF_SYMBOLS = new Set([
  "ARKG",
  "AIQ",
  "AMLP",
  "BOTZ",
  "BUG",
  "CARZ",
  "CIBR",
  "FDIS",
  "FHLC",
  "FTEC",
  "FUTY",
  "HACK",
  "IBB",
  "ICLN",
  "IDU",
  "IRBO",
  "ITA",
  "IYH",
  "IYF",
  "IYW",
  "IYT",
  "KBE",
  "KRE",
  "NLR",
  "OIH",
  "PSI",
  "PTH",
  "QCLN",
  "QQQ",
  "ROBO",
  "ROKT",
  "RYU",
  "SMH",
  "SOXX",
  "SPY",
  "TAN",
  "UFO",
  "URA",
  "URNM",
  "VCR",
  "VDE",
  "VFH",
  "VGT",
  "VHT",
  "VIS",
  "VPU",
  "XBI",
  "XLE",
  "XLF",
  "XLI",
  "XLK",
  "XLP",
  "XLRE",
  "XLU",
  "XLV",
  "XLY",
  "XOP",
  "XAR",
  "XRT"
]);

[
  "ARKF", "ARKK", "ARKW", "ARGT", "ASHR", "AWAY", "BATT", "BCI", "BKCH", "BKLN",
  "BLOK", "BOTZ", "BUG", "CARZ", "CGW", "CLOU", "COMT", "COPX", "CPER", "DBA",
  "DBC", "DVY", "DXJ", "EDV", "EEM", "EPI", "ESPO", "EWG", "EWJ", "EWQ",
  "EWW", "EWU", "EWZ", "EZU", "FCOM", "FDIS", "FEZ", "FIW", "FLIN", "FLJP",
  "FINX", "FXI", "GDX", "GDXJ", "GLD", "GOVT", "GRID", "GSG", "HERO", "HYG",
  "IAK", "IAT", "IBUY", "IDNA", "IEF", "IEMG", "IFRA", "IGV", "IHI", "IJR",
  "ILF", "INDA", "INDY", "IPO", "IPAY", "ITB", "IVW", "IWD", "IWM", "IYR",
  "IYZ", "JETS", "JNK", "KIE", "KWEB", "LIT", "LQD", "MGK", "MCHI", "MOAT",
  "MOO", "MSOS", "NERD", "PAVE", "PBJ", "PDBC", "PEJ", "PHO", "PICK", "PIO",
  "PPA", "QQQJ", "QUAL", "QTUM", "REZ", "SCHD", "SCHA", "SCHE", "SCHG", "SCHH",
  "SIL", "SKYY", "SLV", "SOCL", "SPEM", "SPHB", "SPLV", "SPSM", "TLT", "UNG",
  "URNM", "USMV", "VAW", "VB", "VCR", "VDC", "VCIT", "VGK", "VHT", "VIS",
  "VNQ", "VOX", "VTV", "VUG", "VWO", "VYM", "WCLD", "XBI", "XHB", "XHE",
  "XLC", "XLB", "XLRE", "XLY", "XTN", "YOLO", "ZROZ"
].forEach((symbol) => ETF_SYMBOLS.add(symbol));

interface CoinGeckoCategory {
  id: string;
  name: string;
  market_cap?: number;
  market_cap_change_24h?: number;
  volume_24h?: number;
  top_3_coins_id?: string[];
}

interface CoinMarket {
  id: string;
  symbol: string;
  name: string;
  market_cap: number | null;
  total_volume: number | null;
  price_change_percentage_24h_in_currency?: number | null;
  price_change_percentage_7d_in_currency?: number | null;
  price_change_percentage_30d_in_currency?: number | null;
  price_change_percentage_1y_in_currency?: number | null;
  sparkline_in_7d?: {
    price?: number[];
  };
}

interface YahooChartResponse {
  chart?: {
    result?: {
      timestamp?: number[];
      indicators?: {
        quote?: {
          open?: (number | null)[];
          high?: (number | null)[];
          low?: (number | null)[];
          close?: (number | null)[];
          volume?: (number | null)[];
        }[];
      };
    }[];
    error?: {
      description?: string;
    } | null;
  };
}

interface AlphaVantageDailyResponse {
  "Time Series (Daily)"?: Record<
    string,
    {
      "1. open": string;
      "2. high": string;
      "3. low": string;
      "4. close": string;
      "5. volume": string;
    }
  >;
  "Error Message"?: string;
  Note?: string;
  Information?: string;
}

type BinanceKline = [
  number,
  string,
  string,
  string,
  string,
  string,
  number,
  string,
  number,
  string,
  string,
  string
];

interface NasdaqHistoricalResponse {
  data?: {
    tradesTable?: {
      rows?: {
        date: string;
        close: string;
        volume: string;
        open: string;
        high: string;
        low: string;
      }[];
    };
  } | null;
}

interface BasketAssetMetrics {
  symbol: string;
  name: string;
  role: AssetDrilldownRole;
  metrics: RawAssetMetrics;
}

const marketHistoryCache = new Map<string, { expiresAt: number; promise: Promise<PricePoint[]> }>();
const coingeckoJsonCache = new Map<string, { expiresAt: number; promise: Promise<unknown> }>();
let activeNetworkRequests = 0;
const networkQueue: (() => void)[] = [];
let coinGeckoGate = Promise.resolve();
let lastCoinGeckoRequestAt = 0;

async function withNetworkSlot<T>(task: () => Promise<T>) {
  if (activeNetworkRequests >= MAX_NETWORK_REQUESTS) {
    await new Promise<void>((resolve) => networkQueue.push(resolve));
  }

  activeNetworkRequests += 1;
  try {
    return await task();
  } finally {
    activeNetworkRequests -= 1;
    networkQueue.shift()?.();
  }
}

async function fetchWithTimeout(url: string, init?: RequestInit) {
  return withNetworkSlot(async () => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(url, {
        ...init,
        signal: controller.signal,
        next: { revalidate: 0 }
      });

      if (!response.ok) {
        throw new Error(`${response.status} ${response.statusText}`);
      }

      return response;
    } finally {
      clearTimeout(timeout);
    }
  });
}

async function fetchJsonCached<T>(url: string, ttlMs = COINGECKO_CACHE_TTL_MS): Promise<T> {
  const now = Date.now();
  const cached = coingeckoJsonCache.get(url);
  if (cached && cached.expiresAt > now) {
    return cached.promise as Promise<T>;
  }

  const promise = withCoinGeckoRateLimit(() => fetchWithTimeout(url).then((response) => response.json() as Promise<T>));
  coingeckoJsonCache.set(url, { expiresAt: now + ttlMs, promise });

  try {
    return await promise;
  } catch (error) {
    coingeckoJsonCache.delete(url);
    throw error;
  }
}

async function withCoinGeckoRateLimit<T>(task: () => Promise<T>) {
  const run = coinGeckoGate.then(async () => {
    const waitMs = Math.max(0, COINGECKO_REQUEST_SPACING_MS - (Date.now() - lastCoinGeckoRequestAt));
    if (waitMs > 0) {
      await sleep(waitMs);
    }

    lastCoinGeckoRequestAt = Date.now();
    return task();
  });

  coinGeckoGate = run.then(
    () => undefined,
    () => undefined
  );

  return run;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function toStooqSymbol(symbol: string) {
  return symbol.includes(".") ? symbol.toLowerCase() : `${symbol.toLowerCase()}.us`;
}

export async function fetchStooqHistory(symbol: string): Promise<PricePoint[]> {
  const url = `${STOOQ_BASE_URL}?s=${encodeURIComponent(toStooqSymbol(symbol))}&i=d`;
  const response = await fetchWithTimeout(url);
  const csv = await response.text();

  if (csv.includes("No data") || !csv.includes("Date,Open,High,Low,Close,Volume")) {
    throw new Error(`No Stooq history for ${symbol}`);
  }

  return normalizeHistory(csv
    .trim()
    .split("\n")
    .slice(1)
    .map((line) => {
      const [date, open, high, low, close, volume] = line.split(",");
      return {
        date,
        open: Number(open),
        high: Number(high),
        low: Number(low),
        close: Number(close),
        volume: Number(volume)
      };
    })
  );
}

async function fetchYahooChartHistory(symbol: string): Promise<PricePoint[]> {
  const params = new URLSearchParams({
    range: "8mo",
    interval: "1d",
    events: "history",
    includeAdjustedClose: "true"
  });
  const response = await fetchWithTimeout(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?${params.toString()}`, {
    headers: {
      accept: "application/json",
      "user-agent": "Mozilla/5.0"
    }
  });
  const payload = (await response.json()) as YahooChartResponse;
  const error = payload.chart?.error?.description;
  if (error) {
    throw new Error(`Yahoo chart error for ${symbol}: ${error}`);
  }

  const result = payload.chart?.result?.[0];
  const timestamps = result?.timestamp ?? [];
  const quote = result?.indicators?.quote?.[0];
  if (!timestamps.length || !quote?.close?.length) {
    throw new Error(`No Yahoo chart history for ${symbol}`);
  }

  return normalizeHistory(
    timestamps.map((timestamp, index) => ({
      date: new Date(timestamp * 1000).toISOString().slice(0, 10),
      open: quote.open?.[index] ?? quote.close?.[index] ?? 0,
      high: quote.high?.[index] ?? quote.close?.[index] ?? 0,
      low: quote.low?.[index] ?? quote.close?.[index] ?? 0,
      close: quote.close?.[index] ?? 0,
      volume: quote.volume?.[index] ?? 0
    }))
  );
}

async function fetchAlphaVantageHistory(symbol: string): Promise<PricePoint[]> {
  const apiKey = process.env.ALPHA_VANTAGE_API_KEY;
  if (!apiKey) {
    throw new Error("ALPHA_VANTAGE_API_KEY not configured");
  }

  const params = new URLSearchParams({
    function: "TIME_SERIES_DAILY",
    symbol,
    outputsize: "compact",
    apikey: apiKey
  });
  const response = await fetchWithTimeout(`https://www.alphavantage.co/query?${params.toString()}`);
  const payload = (await response.json()) as AlphaVantageDailyResponse;

  if (payload["Error Message"] || payload.Note || payload.Information) {
    throw new Error(payload["Error Message"] ?? payload.Note ?? payload.Information ?? `No Alpha Vantage history for ${symbol}`);
  }

  const series = payload["Time Series (Daily)"];
  if (!series) {
    throw new Error(`No Alpha Vantage history for ${symbol}`);
  }

  return normalizeHistory(
    Object.entries(series).map(([date, point]) => ({
      date,
      open: Number(point["1. open"]),
      high: Number(point["2. high"]),
      low: Number(point["3. low"]),
      close: Number(point["4. close"]),
      volume: Number(point["5. volume"])
    }))
  );
}

async function fetchBinanceHistory(symbol: string): Promise<PricePoint[]> {
  const params = new URLSearchParams({
    symbol,
    interval: "1d",
    limit: "180"
  });
  const response = await fetchWithTimeout(`${BINANCE_BASE_URL}/klines?${params.toString()}`, {
    headers: {
      accept: "application/json",
      "user-agent": "Mozilla/5.0"
    }
  });
  const payload = (await response.json()) as BinanceKline[];

  if (!Array.isArray(payload) || !payload.length) {
    throw new Error(`No Binance history for ${symbol}`);
  }

  return normalizeHistory(
    payload.map((row) => ({
      date: new Date(row[0]).toISOString().slice(0, 10),
      open: Number(row[1]),
      high: Number(row[2]),
      low: Number(row[3]),
      close: Number(row[4]),
      volume: Number(row[5])
    }))
  );
}

async function fetchNasdaqHistory(symbol: string, assetClass: "etf" | "stocks"): Promise<PricePoint[]> {
  const to = new Date();
  const from = new Date(to);
  from.setDate(from.getDate() - 230);

  const params = new URLSearchParams({
    assetclass: assetClass,
    fromdate: formatDate(from),
    todate: formatDate(to),
    limit: "180"
  });
  const response = await fetchWithTimeout(`https://api.nasdaq.com/api/quote/${symbol}/historical?${params.toString()}`, {
    headers: {
      accept: "application/json",
      "user-agent": "Mozilla/5.0"
    }
  });
  const payload = (await response.json()) as NasdaqHistoricalResponse;
  const rows = payload.data?.tradesTable?.rows ?? [];

  if (!rows.length) {
    throw new Error(`No Nasdaq ${assetClass} history for ${symbol}`);
  }

  return normalizeHistory(rows
    .map((row) => ({
      date: parseNasdaqDate(row.date),
      open: parseNasdaqNumber(row.open),
      high: parseNasdaqNumber(row.high),
      low: parseNasdaqNumber(row.low),
      close: parseNasdaqNumber(row.close),
      volume: parseNasdaqNumber(row.volume)
    }))
  );
}

async function fetchFreeMarketHistory(symbol: string): Promise<PricePoint[]> {
  const cached = marketHistoryCache.get(symbol);
  const now = Date.now();
  if (cached && cached.expiresAt > now) {
    return cached.promise;
  }

  const promise = fetchFreeMarketHistoryUncached(symbol);
  marketHistoryCache.set(symbol, { expiresAt: now + MARKET_HISTORY_CACHE_TTL_MS, promise });

  try {
    return await promise;
  } catch (error) {
    marketHistoryCache.delete(symbol);
    throw error;
  }
}

async function fetchFreeMarketHistoryUncached(symbol: string): Promise<PricePoint[]> {
  const assetClass = ETF_SYMBOLS.has(symbol) ? "etf" : "stocks";
  const errors: string[] = [];

  try {
    return await fetchYahooChartHistory(symbol);
  } catch (error) {
    errors.push(`Yahoo ${readProviderError(error)}`);
  }

  try {
    return await fetchNasdaqHistory(symbol, assetClass);
  } catch (error) {
    errors.push(`Nasdaq ${readProviderError(error)}`);
    try {
      return await fetchNasdaqHistory(symbol, assetClass === "etf" ? "stocks" : "etf");
    } catch (alternateError) {
      errors.push(`Nasdaq-alt ${readProviderError(alternateError)}`);
    }
  }

  try {
    return await fetchStooqHistory(symbol);
  } catch (error) {
    errors.push(`Stooq ${readProviderError(error)}`);
  }

  if (process.env.ALPHA_VANTAGE_API_KEY) {
    try {
      return await fetchAlphaVantageHistory(symbol);
    } catch (error) {
      errors.push(`AlphaVantage ${readProviderError(error)}`);
    }
  }

  throw new Error(`No free market history for ${symbol}: ${errors.join(" | ")}`);
}

export async function fetchEquityBasketMetrics(basket: BasketDefinition) {
  const symbols = basket.symbols ?? [];
  const histories = await Promise.allSettled(symbols.map((symbol) => fetchFreeMarketHistory(symbol)));
  const successful = histories
    .map((result, index) => ({
      symbol: symbols[index],
      result
    }))
    .filter(
      (item): item is { symbol: string; result: PromiseFulfilledResult<PricePoint[]> } => item.result.status === "fulfilled"
    );
  const failedSymbols = histories
    .map((result, index) => ({
      symbol: symbols[index],
      result
    }))
    .filter((item) => item.result.status === "rejected")
    .map((item) => item.symbol);

  if (!successful.length) {
    throw new Error(`No live equity data for ${basket.name}`);
  }

  const assetMetrics: BasketAssetMetrics[] = successful.map((item) => ({
    symbol: item.symbol,
    name: item.symbol,
    role: ETF_SYMBOLS.has(item.symbol) ? "ETF" : "Stock",
    metrics: calculateAssetMetrics(item.result.value)
  }));

  const composite: RawAssetMetrics = {
    flowProxy: average(assetMetrics.map((item) => item.metrics.flowProxy)),
    return1w: average(assetMetrics.map((item) => item.metrics.return1w)),
    return1m: average(assetMetrics.map((item) => item.metrics.return1m)),
    return3m: average(assetMetrics.map((item) => item.metrics.return3m)),
    return6m: average(assetMetrics.map((item) => item.metrics.return6m)),
    volumeTrend: average(assetMetrics.map((item) => item.metrics.volumeTrend)),
    sparkline: buildAverageSparkline(assetMetrics.map((item) => item.metrics.sparkline))
  };
  const quality = coverageQuality(successful.length, symbols.length);

  return {
    metrics: composite,
    representativeAssets: assetMetrics.map((item) => item.symbol),
    assetMetrics,
    dataQuality: quality,
    warning: quality === "live" ? null : `${basket.name}: ${successful.length}/${symbols.length} Asset-Historien verfugbar (${failedSymbols.join(", ")} fehlen).`
  };
}

export async function fetchEquityBenchmarkMetrics(symbols: string[]) {
  const histories = await Promise.allSettled(symbols.map((symbol) => fetchFreeMarketHistory(symbol)));
  const metrics = histories
    .filter((result): result is PromiseFulfilledResult<PricePoint[]> => result.status === "fulfilled")
    .map((result) => calculateAssetMetrics(result.value));

  if (!metrics.length) {
    return undefined;
  }

  return {
    return1w: average(metrics.map((metric) => metric.return1w)),
    return1m: average(metrics.map((metric) => metric.return1m)),
    return3m: average(metrics.map((metric) => metric.return3m)),
    return6m: average(metrics.map((metric) => metric.return6m))
  };
}

export async function fetchCoinGeckoCategories() {
  return fetchJsonCached<CoinGeckoCategory[]>(`${COINGECKO_BASE_URL}/coins/categories?order=market_cap_desc`);
}

async function fetchCoinsForCategory(categoryId: string) {
  const params = new URLSearchParams({
    vs_currency: "usd",
    category: categoryId,
    order: "market_cap_desc",
    per_page: "18",
    page: "1",
    sparkline: "true",
    price_change_percentage: "24h,7d,30d,1y"
  });
  return fetchJsonCached<CoinMarket[]>(`${COINGECKO_BASE_URL}/coins/markets?${params.toString()}`);
}

async function fetchCoinsForIds(ids: string[]) {
  const params = new URLSearchParams({
    vs_currency: "usd",
    ids: ids.join(","),
    order: "market_cap_desc",
    per_page: String(Math.max(ids.length, 1)),
    page: "1",
    sparkline: "true",
    price_change_percentage: "24h,7d,30d,1y"
  });
  return fetchJsonCached<CoinMarket[]>(`${COINGECKO_BASE_URL}/coins/markets?${params.toString()}`);
}

function findMatchingCategory(categories: CoinGeckoCategory[], hints: string[]) {
  const normalizedHints = hints.map((hint) => hint.toLowerCase());

  return categories.find((category) => {
    const haystack = `${category.name} ${category.id}`.toLowerCase();
    return normalizedHints.some((hint) => haystack.includes(hint));
  });
}

export async function fetchCryptoBasketMetrics(basket: BasketDefinition) {
  if (basket.symbols?.length) {
    try {
      return await fetchCryptoPairBasketMetrics(basket);
    } catch {
      // CoinGecko remains the fallback for crypto baskets if exchange OHLCV is temporarily unavailable.
    }
  }

  if (basket.coingeckoCoinIds?.length) {
    const coins = await fetchCoinsForIds(basket.coingeckoCoinIds);
    if (coins.length) {
      return buildCryptoMetricsFromCoins(
        coins,
        basket.coingeckoCoinIds.length,
        coins.length === basket.coingeckoCoinIds.length
          ? null
          : `${basket.name}: ${basket.coingeckoCoinIds.length - coins.length} von ${basket.coingeckoCoinIds.length} CoinGecko-Coin-IDs nicht verfugbar.`
      );
    }
  }

  const category: Pick<CoinGeckoCategory, "id" | "name" | "market_cap_change_24h"> | undefined =
    basket.coingeckoCategoryIds?.length
      ? { id: basket.coingeckoCategoryIds[0], name: basket.coingeckoCategoryIds[0], market_cap_change_24h: undefined }
      : findMatchingCategory(await fetchCoinGeckoCategories(), basket.coingeckoHints ?? []);

  if (!category) {
    throw new Error(`No CoinGecko category match for ${basket.name}`);
  }

  const coins = await fetchCoinsForCategory(category.id);
  return buildCryptoMetricsFromCoins(coins, undefined, null, category.market_cap_change_24h);
}

async function fetchCryptoPairBasketMetrics(basket: BasketDefinition) {
  const symbols = basket.symbols ?? [];
  const histories = await Promise.allSettled(symbols.map((symbol) => fetchBinanceHistory(symbol)));
  const successful = histories
    .map((result, index) => ({
      symbol: symbols[index],
      result
    }))
    .filter(
      (item): item is { symbol: string; result: PromiseFulfilledResult<PricePoint[]> } => item.result.status === "fulfilled"
    );
  const failedSymbols = histories
    .map((result, index) => ({
      symbol: symbols[index],
      result
    }))
    .filter((item) => item.result.status === "rejected")
    .map((item) => item.symbol);

  if (!successful.length) {
    throw new Error(`No live crypto OHLCV for ${basket.name}`);
  }

  const assetMetrics: BasketAssetMetrics[] = successful.map((item) => {
    const formatted = formatCryptoPair(item.symbol);
    return {
      symbol: formatted,
      name: formatted,
      role: "Pair",
      metrics: calculateAssetMetrics(item.result.value)
    };
  });
  const composite: RawAssetMetrics = {
    flowProxy: average(assetMetrics.map((item) => item.metrics.flowProxy)),
    return1w: average(assetMetrics.map((item) => item.metrics.return1w)),
    return1m: average(assetMetrics.map((item) => item.metrics.return1m)),
    return3m: average(assetMetrics.map((item) => item.metrics.return3m)),
    return6m: average(assetMetrics.map((item) => item.metrics.return6m)),
    volumeTrend: average(assetMetrics.map((item) => item.metrics.volumeTrend)),
    sparkline: buildAverageSparkline(assetMetrics.map((item) => item.metrics.sparkline))
  };
  const quality = coverageQuality(successful.length, symbols.length);

  return {
    metrics: composite,
    representativeAssets: assetMetrics.map((item) => item.symbol),
    assetMetrics,
    dataQuality: quality,
    warning: quality === "live" ? null : `${basket.name}: ${successful.length}/${symbols.length} Exchange-Historien verfugbar (${failedSymbols.join(", ")} fehlen).`
  };
}

function buildCryptoMetricsFromCoins(
  coins: CoinMarket[],
  expectedCount?: number,
  warning: string | null = null,
  categoryMarketCapChange24h?: number
) {
  const liquidCoins = coins.filter((coin) => (coin.market_cap ?? 0) > 0);
  const topCoins = liquidCoins.slice(0, 5);

  if (!liquidCoins.length) {
    throw new Error("No liquid CoinGecko markets returned.");
  }

  const weighted = (getter: (coin: CoinMarket) => number | null | undefined) =>
    weightedAverage(
      liquidCoins.map((coin) => ({
        value: getter(coin) ?? 0,
        weight: coin.market_cap ?? 0
      }))
    );

  const return1w = weighted((coin) => coin.price_change_percentage_7d_in_currency);
  const return1m = weighted((coin) => coin.price_change_percentage_30d_in_currency);
  const return6m = weighted((coin) => {
    const yearly = coin.price_change_percentage_1y_in_currency ?? 0;
    return yearly / 2;
  });
  const volumeToMarketCap = weightedAverage(
    liquidCoins.map((coin) => ({
      value: (coin.total_volume ?? 0) / Math.max(coin.market_cap ?? 1, 1),
      weight: coin.market_cap ?? 0
    }))
  );
  const categoryMove = categoryMarketCapChange24h ?? weighted((coin) => coin.price_change_percentage_24h_in_currency);
  const sparkline = buildAverageSparkline(
    topCoins
      .map((coin) => coin.sparkline_in_7d?.price)
      .filter((series): series is number[] => Boolean(series?.length))
  );
  const assetMetrics: BasketAssetMetrics[] = liquidCoins.map((coin) => ({
    symbol: coin.symbol.toUpperCase(),
    name: coin.name,
    role: "Coin",
    metrics: calculateCoinMarketMetrics(coin, categoryMarketCapChange24h)
  }));

  return {
    metrics: {
      flowProxy: 50 + categoryMove * 3.8 + volumeToMarketCap * 180,
      return1w,
      return1m,
      return3m: return1m * 1.8,
      return6m,
      volumeTrend: volumeToMarketCap * 100,
      sparkline
    } satisfies RawAssetMetrics,
    representativeAssets: topCoins.map((coin) => coin.symbol.toUpperCase()),
    assetMetrics,
    dataQuality: expectedCount ? coverageQuality(liquidCoins.length, expectedCount) : ("live" as const),
    warning: expectedCount && coverageQuality(liquidCoins.length, expectedCount) === "partial" ? warning : null
  };
}

function calculateCoinMarketMetrics(coin: CoinMarket, categoryMarketCapChange24h?: number): RawAssetMetrics {
  const volumeToMarketCap = (coin.total_volume ?? 0) / Math.max(coin.market_cap ?? 1, 1);
  const return1w = coin.price_change_percentage_7d_in_currency ?? 0;
  const return1m = coin.price_change_percentage_30d_in_currency ?? 0;
  const yearly = coin.price_change_percentage_1y_in_currency ?? 0;
  const categoryMove = categoryMarketCapChange24h ?? coin.price_change_percentage_24h_in_currency ?? 0;

  return {
    flowProxy: 50 + categoryMove * 3.8 + volumeToMarketCap * 180,
    return1w,
    return1m,
    return3m: return1m * 1.8,
    return6m: yearly / 2,
    volumeTrend: volumeToMarketCap * 100,
    sparkline: coin.sparkline_in_7d?.price?.slice(-34) ?? []
  };
}

export async function fetchCryptoBenchmarkMetrics() {
  try {
    const histories = await Promise.allSettled(["BTCUSDT", "ETHUSDT"].map((symbol) => fetchBinanceHistory(symbol)));
    const metrics = histories
      .filter((result): result is PromiseFulfilledResult<PricePoint[]> => result.status === "fulfilled")
      .map((result) => calculateAssetMetrics(result.value));

    if (metrics.length) {
      return {
        return1w: average(metrics.map((metric) => metric.return1w)),
        return1m: average(metrics.map((metric) => metric.return1m)),
        return3m: average(metrics.map((metric) => metric.return3m)),
        return6m: average(metrics.map((metric) => metric.return6m))
      };
    }
  } catch {
    // CoinGecko remains a secondary benchmark source.
  }

  const coins = await fetchCoinsForIds(["bitcoin", "ethereum"]);

  if (!coins.length) {
    return undefined;
  }

  return {
    return1w: average(coins.map((coin) => coin.price_change_percentage_7d_in_currency ?? 0)),
    return1m: average(coins.map((coin) => coin.price_change_percentage_30d_in_currency ?? 0)),
    return3m: average(coins.map((coin) => (coin.price_change_percentage_30d_in_currency ?? 0) * 1.8)),
    return6m: average(coins.map((coin) => (coin.price_change_percentage_1y_in_currency ?? 0) / 2))
  };
}

function buildAverageSparkline(seriesList: number[][]) {
  const clean = seriesList.filter((series) => series.length >= 8);
  if (!clean.length) {
    return [];
  }

  const length = Math.min(...clean.map((series) => series.length), 34);
  const aligned = clean.map((series) => series.slice(-length));
  const baseAdjusted = aligned.map((series) => {
    const first = series[0] || 1;
    return series.map((value) => pctChange(value, first));
  });

  return Array.from({ length }, (_, index) => Number(average(baseAdjusted.map((series) => series[index])).toFixed(2)));
}

function coverageQuality(successful: number, expected: number) {
  if (expected <= 0 || successful <= 0) {
    return "partial" as const;
  }

  const coverage = successful / expected;
  const minimum = expected <= 3 ? expected : Math.min(4, expected);
  return successful >= minimum && coverage >= 0.75 ? ("live" as const) : ("partial" as const);
}

function normalizeHistory(points: PricePoint[]) {
  const byDate = new Map<string, PricePoint>();

  points
    .filter(
      (point) =>
        Boolean(point.date) &&
        Number.isFinite(point.open) &&
        Number.isFinite(point.high) &&
        Number.isFinite(point.low) &&
        Number.isFinite(point.close) &&
        point.close > 0 &&
        point.high >= point.low
    )
    .forEach((point) => {
      byDate.set(point.date, {
        ...point,
        volume: Number.isFinite(point.volume) && point.volume > 0 ? point.volume : 0
      });
    });

  const ordered = Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
  if (ordered.length < 90) {
    throw new Error(`Only ${ordered.length} clean daily bars returned.`);
  }

  const latest = ordered.at(-1);
  if (latest && daysBetween(latest.date, new Date()) > 10) {
    throw new Error(`Latest clean bar is stale (${latest.date}).`);
  }

  return ordered;
}

function formatDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

function parseNasdaqDate(value: string) {
  const [month, day, year] = value.split("/");
  return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
}

function parseNasdaqNumber(value: string) {
  return Number(value.replaceAll("$", "").replaceAll(",", "").trim());
}

function formatCryptoPair(symbol: string) {
  return symbol.replace(/USDT$/, "");
}

function daysBetween(date: string, now: Date) {
  const left = new Date(`${date}T00:00:00Z`).getTime();
  const right = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.abs(right - left) / 86_400_000;
}

function readProviderError(error: unknown) {
  return error instanceof Error ? error.message : "unavailable";
}
