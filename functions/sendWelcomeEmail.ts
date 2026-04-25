export default async function handler(req: Request) {
  const { email, name } = await req.json();

  const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${RESEND_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from: "MarketPulse AI <hello@wealthyqueenmyah.com>",
      to: email,
      subject: "Welcome to MarketPulse AI 🎉 Your Free Trial Has Begun!",
      html: `
        <div style="background-color:#0a0f1e;color:#ffffff;font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:40px 30px;border-radius:12px;">
          <div style="text-align:center;margin-bottom:30px;">
            <h1 style="color:#FFD700;font-size:28px;margin:0;">📈 MarketPulse AI</h1>
            <p style="color:#a0aec0;font-size:14px;margin-top:5px;">AI-Powered Market Intelligence</p>
          </div>

          <h2 style="color:#FFD700;font-size:22px;">Welcome${name ? ', ' + name : ''}! 🎉</h2>

          <p style="color:#e2e8f0;font-size:16px;line-height:1.6;">
            Your <strong style="color:#FFD700;">7-day free trial</strong> has officially started! You now have full access to MarketPulse AI — your personal AI-powered market intelligence platform.
          </p>

          <div style="background:#1a2744;border-left:4px solid #FFD700;padding:20px;border-radius:8px;margin:25px 0;">
            <h3 style="color:#FFD700;margin:0 0 15px 0;">✨ What You Get Access To:</h3>
            <ul style="color:#e2e8f0;font-size:15px;line-height:2;margin:0;padding-left:20px;">
              <li>📊 Live stock prices & real-time charts</li>
              <li>🤖 AI-powered trade signals & analysis</li>
              <li>📉 RSI, MACD, Bollinger Bands & more</li>
              <li>💎 Hidden Gems — early stage high-conviction picks</li>
              <li>🎯 Smart Investment Guide with risk management</li>
            </ul>
          </div>

          <div style="text-align:center;margin:30px 0;">
            <a href="https://brave-app-50c64f23.base44.app/Home" 
               style="background:#FFD700;color:#0a0f1e;padding:14px 35px;border-radius:8px;text-decoration:none;font-weight:bold;font-size:16px;display:inline-block;">
              🚀 Launch MarketPulse AI
            </a>
          </div>

          <p style="color:#e2e8f0;font-size:15px;line-height:1.6;">
            After your 7-day trial, your subscription will be <strong style="color:#FFD700;">$19.99/month</strong>. You can cancel anytime before the trial ends.
          </p>

          <p style="color:#e2e8f0;font-size:15px;line-height:1.6;">
            If you have any questions, just reply to this email — we're here to help!
          </p>

          <p style="color:#FFD700;font-size:15px;">
            To your wealth & freedom,<br/>
            <strong>Giftay Kingston</strong><br/>
            <em style="color:#a0aec0;">AI Deployment Strategist & Specialist</em><br/>
            <em style="color:#a0aec0;">The Freedom & Safety Movement</em>
          </p>

          <hr style="border:1px solid #1a2744;margin:30px 0;"/>
          <p style="color:#4a5568;font-size:12px;text-align:center;">
            MarketPulse AI · hello@wealthyqueenmyah.com<br/>
            For educational purposes only. Not financial advice.
          </p>
        </div>
      `
    })
  });

  const data = await res.json();

  if (!res.ok) {
    return new Response(JSON.stringify({ error: data }), { status: 500 });
  }

  return new Response(JSON.stringify({ success: true, id: data.id }), { status: 200 });
}
