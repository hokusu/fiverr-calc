import { NextResponse } from "next/server";

type ExchangeApiResponse = {
  rates?: {
    CNY?: number;
    HKD?: number;
  };
};

const exchangeApiUrl = "https://open.er-api.com/v6/latest/USD";
const bocRatesUrl = "https://www.bankofchina.com/sourcedb/whpj/index.html";

function readBocCashBuyingRate(html: string, currencyName: string) {
  const rowPattern = new RegExp(`<tr[^>]+data-currency=['"]${currencyName}['"][\\s\\S]*?</tr>`, "u");
  const row = html.match(rowPattern)?.[0] ?? "";
  const cells = [...row.matchAll(/<td[^>]*>\s*([\d.]+)\s*<\/td>/gu)].map((match) => Number(match[1]));
  const ratePerHundred = cells[0] ?? 0;

  return Number.isFinite(ratePerHundred) && ratePerHundred > 0 ? ratePerHundred / 100 : null;
}

async function fetchMarketRates() {
  const response = await fetch(exchangeApiUrl, {
    cache: "no-store",
    headers: {
      accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(`Exchange rate API returned ${response.status}`);
  }

  const data = (await response.json()) as ExchangeApiResponse;
  const usdCny = data.rates?.CNY;
  const usdHkd = data.rates?.HKD;

  if (!usdCny || !usdHkd) {
    throw new Error("Exchange rate API response is missing CNY or HKD");
  }

  return { usdCny, usdHkd };
}

async function fetchBocRates() {
  const response = await fetch(bocRatesUrl, {
    cache: "no-store",
    headers: {
      accept: "text/html",
    },
  });

  if (!response.ok) {
    throw new Error(`Bank of China rates page returned ${response.status}`);
  }

  const html = await response.text();
  return {
    usdCnyCashBuying: readBocCashBuyingRate(html, "美元"),
    hkdCnyCashBuying: readBocCashBuyingRate(html, "港币"),
  };
}

export async function GET() {
  try {
    const [{ usdCny, usdHkd }, bocRates] = await Promise.all([fetchMarketRates(), fetchBocRates()]);

    return NextResponse.json({
      rates: {
        google: usdCny,
        boc: bocRates.usdCnyCashBuying ?? usdCny * 0.998,
        paypalHkd: usdHkd * 0.975,
        hkdCny: bocRates.hkdCnyCashBuying ?? (usdCny / usdHkd) * 0.998,
      },
      sources: {
        boc: bocRates.usdCnyCashBuying ? "bankofchina" : "estimated",
        hkdCny: bocRates.hkdCnyCashBuying ? "bankofchina" : "estimated",
        paypalHkd: "estimated",
      },
    });
  } catch (error) {
    console.error("Failed to fetch exchange rates", error);
    return NextResponse.json({ error: "Failed to fetch exchange rates" }, { status: 502 });
  }
}
