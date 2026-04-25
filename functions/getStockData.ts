import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

// Yahoo Finance proxy — bypasses CORS for browser clients
Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
      },
    });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const symbol = (body.symbol || "TSLA").toUpperCase();
    const days = body.days || 90;

    // Map days to Yahoo Finance range
    let range = "3mo";
    let interval = "1d";
    if (days <= 7) { range = "5d"; interval = "1d"; }
    else if (days <= 30) { range = "1mo"; interval = "1d"; }
    else if (days <= 90) { range = "3mo"; interval = "1d"; }
    else if (days <= 365) { range = "1y"; interval = "1wk"; }
    else { range = "5y"; interval = "1mo"; }

    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?interval=${interval}&range=${range}`;
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
        "Accept": "application/json",
      }
    });

    const json = await res.json();
    const result = json?.chart?.result?.[0];

    if (!result) {
      return Response.json({ error: "No data found for " + symbol }, {
        status: 404,
        headers: { "Access-Control-Allow-Origin": "*" }
      });
    }

    const timestamps = result.timestamp || [];
    const q = result.indicators?.quote?.[0] || {};
    const opens = q.open || [];
    const highs = q.high || [];
    const lows = q.low || [];
    const closes = q.close || [];
    const volumes = q.volume || [];

    const bars = timestamps.map((t: number, i: number) => ({
      t: t * 1000,
      o: opens[i] ? parseFloat(opens[i].toFixed(2)) : null,
      h: highs[i] ? parseFloat(highs[i].toFixed(2)) : null,
      l: lows[i] ? parseFloat(lows[i].toFixed(2)) : null,
      c: closes[i] ? parseFloat(closes[i].toFixed(2)) : null,
      v: volumes[i] || 0,
    })).filter((b: any) => b.c !== null && b.c > 0);

    return Response.json({ symbol, bars }, {
      headers: { "Access-Control-Allow-Origin": "*" }
    });

  } catch (error) {
    return Response.json({ error: error.message }, {
      status: 500,
      headers: { "Access-Control-Allow-Origin": "*" }
    });
  }
});
