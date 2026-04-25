export default async function analyzeMarket(req: Request) {
  const { symbol, priceData, currentPrice, change, ma5, ma10, volume } = await req.json();

  const OPENAI_API_KEY = "YOUR_OPENAI_API_KEY_HERE";

  const prompt = `You are a world-class financial analyst. Analyze the following market data for ${symbol}.

MARKET DATA:
- Stock Symbol: ${symbol}
- Current Price: $${currentPrice}
- Today's Change: ${change}%
- 5-Day Moving Average: $${ma5}
- 10-Day Moving Average: $${ma10}
- Recent Volume: ${volume}
- Last 10 closing prices: ${priceData.slice(-10).map((d: any) => `$${d.c}`).join(", ")}

Please provide:
1. MARKET SENTIMENT (Bullish/Bearish/Neutral) with explanation
2. SHORT-TERM PREDICTION (next 1-5 days) with price target range
3. KEY RISKS to watch out for
4. TRADING RECOMMENDATION with reasoning
5. CONFIDENCE LEVEL (Low/Medium/High) and why

Keep your analysis concise, sharp and professional. Use bullet points. Be direct and specific.`;

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: "You are a world-class financial market analyst. Always include a disclaimer that this is for educational purposes only." },
        { role: "user", content: prompt }
      ],
      max_tokens: 800,
      temperature: 0.7,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    return Response.json({ error: data.error?.message || "OpenAI error" }, { status: 500 });
  }

  const analysis = data.choices[0].message.content;
  return Response.json({ analysis, symbol, timestamp: new Date().toISOString() });
}
