export default async function getTickerPrices(req: Request) {
  const POLYGON_API_KEY = "mIFpT0LYXlaHbKJfQXZNEOjqFbtSxeXW";
  const tickers = "TSLA,AAPL,NVDA,AMZN,MSFT,SPY,META,GOOGL,AMD,NFLX,DIS,JPM";

  try {
    const response = await fetch(
      `https://api.polygon.io/v2/snapshot/locale/us/markets/stocks/tickers?tickers=${tickers}&apiKey=${POLYGON_API_KEY}`
    );

    if (!response.ok) {
      return Response.json({ error: "Polygon API error", status: response.status }, { status: 500 });
    }

    const data = await response.json();

    const prices: Record<string, { price: number; change: number; changePercent: number }> = {};

    if (data.tickers && Array.isArray(data.tickers)) {
      for (const ticker of data.tickers) {
        const symbol = ticker.ticker;
        const price =
          ticker.day?.c ||
          ticker.lastTrade?.p ||
          ticker.prevDay?.c ||
          0;
        const changePercent = ticker.todaysChangePerc || 0;
        const change = ticker.todaysChange || 0;

        prices[symbol] = {
          price: parseFloat(price.toFixed(2)),
          change: parseFloat(change.toFixed(2)),
          changePercent: parseFloat(changePercent.toFixed(2)),
        };
      }
    }

    return Response.json({ prices, timestamp: new Date().toISOString() });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
