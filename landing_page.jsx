import React, { useEffect, useState } from "react";
import { User } from "@/api/entities";

function FAQItem({ q, a }) {
  const [open, setOpen] = React.useState(false);
  return (
    <div onClick={() => setOpen(!open)} style={{ background: "#0d1f3c", borderRadius: 12, padding: "18px 20px", marginBottom: 12, border: "1px solid #1e2d4a", cursor: "pointer", transition: "border-color 0.2s" }}
      onMouseEnter={e => e.currentTarget.style.borderColor = "#ffd740"}
      onMouseLeave={e => e.currentTarget.style.borderColor = "#1e2d4a"}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ fontWeight: 700, fontSize: 14, color: "#fff", paddingRight: 16 }}>{q}</div>
        <div style={{ color: "#ffd740", fontSize: 18, fontWeight: 900, flexShrink: 0 }}>{open ? "−" : "+"}</div>
      </div>
      {open && <div style={{ color: "#8899bb", fontSize: 13, lineHeight: 1.7, marginTop: 12, borderTop: "1px solid #1e2d4a", paddingTop: 12 }}>{a}</div>}
    </div>
  );
}

export default function LandingPage() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    User.me().then(u => { setUser(u); setChecking(false); }).catch(() => setChecking(false));
  }, []);

  if (checking) return <div style={{background:"#050f24",minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center"}}><div style={{color:"#ffd740",fontSize:18}}>Loading...</div></div>;

  if (user) {
    window.location.href = "/Home";
    return null;
  }

  return (
    <div style={{ background: "linear-gradient(135deg, #050f24 0%, #0a1628 50%, #050f24 100%)", minHeight: "100vh", fontFamily: "'Inter', sans-serif", color: "#fff", overflowX: "hidden" }}>

      {/* Ticker tape */}
      <div style={{ background: "#0d1f3c", borderBottom: "1px solid #1e2d4a", padding: "8px 0", overflow: "hidden" }}>
        <div style={{ display: "flex", gap: 32, animation: "ticker 30s linear infinite", whiteSpace: "nowrap" }}>
          {[...Array(2)].flatMap(() => [
            { symbol: "TSLA", price: "373.25", change: "+2.14" }, { symbol: "AAPL", price: "213.49", change: "+0.86" },
            { symbol: "NVDA", price: "881.86", change: "+3.21" }, { symbol: "AMZN", price: "196.33", change: "+1.44" },
            { symbol: "MSFT", price: "432.82", change: "+0.67" }, { symbol: "SPY", price: "528.75", change: "+1.02" },
            { symbol: "META", price: "574.72", change: "+2.88" }, { symbol: "GOOGL", price: "159.27", change: "+1.53" },
          ]).map((t, i) => (
            <span key={i} style={{ fontSize: 12, fontWeight: 700 }}>
              <span style={{ color: "#ffd740" }}>{t.symbol}</span>
              <span style={{ color: "#ccd6f6", marginLeft: 6 }}>${t.price}</span>
              <span style={{ color: "#00c853", marginLeft: 6 }}>▲{t.change}%</span>
            </span>
          ))}
        </div>
      </div>

      <style>{`
        @keyframes ticker { from { transform: translateX(0) } to { transform: translateX(-50%) } }
        @keyframes fadeUp { from { opacity:0; transform:translateY(30px) } to { opacity:1; transform:translateY(0) } }
        @keyframes pulse { 0%,100% { box-shadow: 0 0 20px #ffd74066 } 50% { box-shadow: 0 0 40px #ffd740aa } }
        .cta-btn:hover { transform: scale(1.04) !important; transition: transform 0.2s ease; }
        .annual-btn:hover { transform: scale(1.04) !important; transition: transform 0.2s ease; }
        .login-btn:hover { background: #1e2d4a !important; }
        .feature-card:hover { transform: translateY(-4px); transition: transform 0.2s ease; border-color: #ffd740 !important; }
      `}</style>

      {/* Hero */}
      <div style={{ textAlign: "center", padding: "60px 24px 40px", animation: "fadeUp 0.8s ease" }}>
        <div style={{ fontSize: 48, marginBottom: 8 }}>👑</div>
        <h1 style={{ fontSize: 42, fontWeight: 900, margin: "0 0 8px", background: "linear-gradient(90deg, #ffd740, #ffffff, #ffd740)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
          MarketPulse AI
        </h1>
        <p style={{ color: "#8899bb", fontSize: 15, margin: "0 0 32px", letterSpacing: 2, textTransform: "uppercase" }}>
          Professional Market Intelligence Platform
        </p>
        <h2 style={{ fontSize: 26, fontWeight: 700, margin: "0 0 12px", color: "#fff", lineHeight: 1.3 }}>
          Invest Smarter with AI-Powered<br />Real-Time Market Signals
        </h2>
        <p style={{ color: "#8899bb", fontSize: 16, maxWidth: 480, margin: "0 auto 40px", lineHeight: 1.7 }}>
          Stop guessing. Get live buy/sell signals, AI analysis, candlestick charts, and options insights — all in one professional platform built for serious investors.
        </p>

        {/* CTA Buttons */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
          <a href="https://buy.stripe.com/aFaaEYaligq6a0G7Zs3VC02" target="_blank" rel="noreferrer"
            className="cta-btn"
            style={{ display: "block", background: "linear-gradient(90deg, #ffd740, #ffab00)", color: "#000", fontWeight: 900, fontSize: 18, padding: "18px 48px", borderRadius: 50, textDecoration: "none", animation: "pulse 2s infinite", maxWidth: 340, width: "100%" }}>
            🚀 Start Free 7-Day Trial
          </a>
          <p style={{ color: "#8899bb", fontSize: 13, margin: 0 }}>Then $19.99/month. Cancel anytime.</p>

          {/* Annual Plan */}
          <div style={{ position: "relative", maxWidth: 340, width: "100%" }}>
            <div style={{ position: "absolute", top: -12, left: "50%", transform: "translateX(-50%)", background: "linear-gradient(90deg, #00c853, #1de9b6)", color: "#000", fontSize: 10, fontWeight: 900, padding: "3px 12px", borderRadius: 20, whiteSpace: "nowrap", zIndex: 1 }}>
              🔥 BEST VALUE — SAVE $140/YEAR
            </div>
            <a href="https://buy.stripe.com/eVq28sc9q1vcdcSfrU3VC03" target="_blank" rel="noreferrer"
              className="annual-btn"
              style={{ display: "block", background: "linear-gradient(90deg, #1a3a5c, #0d2540)", color: "#ffd740", fontWeight: 900, fontSize: 16, padding: "18px 48px", borderRadius: 50, textDecoration: "none", border: "2px solid #ffd740", width: "100%", boxSizing: "border-box" }}>
              💰 Annual Plan — $99.95/year
            </a>
            <p style={{ color: "#8899bb", fontSize: 12, margin: "6px 0 0" }}>That's just $8.33/month — 58% savings!</p>
          </div>

          <a href="/Home" className="login-btn"
            style={{ display: "block", background: "#0d1f3c", color: "#ffd740", fontWeight: 700, fontSize: 15, padding: "14px 40px", borderRadius: 50, textDecoration: "none", border: "1px solid #1e2d4a", maxWidth: 340, width: "100%", boxSizing: "border-box" }}>
            Already a member? Login →
          </a>
        </div>
      </div>

      {/* Features */}
      <div style={{ padding: "20px 20px 60px", maxWidth: 700, margin: "0 auto" }}>
        <h3 style={{ textAlign: "center", color: "#ffd740", fontSize: 18, fontWeight: 800, marginBottom: 24, textTransform: "uppercase", letterSpacing: 2 }}>
          Everything You Need to Trade with Confidence
        </h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 14 }}>
          {[
            { icon: "📊", title: "Live Charts", desc: "Candlestick charts with 9 timeframes" },
            { icon: "🎯", title: "Buy/Sell Signals", desc: "AI-powered trade signals with confidence scores" },
            { icon: "🤖", title: "AI Analysis", desc: "GPT-4 market breakdown on demand" },
            { icon: "⚡", title: "Options Insights", desc: "Strike prices, expiry & premium estimates" },
            { icon: "📘", title: "Investment Guide", desc: "Personalized strategy for your budget" },
            { icon: "💎", title: "Hidden Gems", desc: "High-potential speculative picks" },
          ].map((f, i) => (
            <div key={i} className="feature-card" style={{ background: "#0d1f3c", borderRadius: 14, padding: "18px 14px", textAlign: "center", border: "1px solid #1e2d4a", cursor: "default" }}>
              <div style={{ fontSize: 28, marginBottom: 8 }}>{f.icon}</div>
              <div style={{ color: "#ffd740", fontWeight: 800, fontSize: 13, marginBottom: 6 }}>{f.title}</div>
              <div style={{ color: "#8899bb", fontSize: 11, lineHeight: 1.5 }}>{f.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Social Proof */}
      <div style={{ background: "#0d1f3c", padding: "40px 24px", textAlign: "center", borderTop: "1px solid #1e2d4a", borderBottom: "1px solid #1e2d4a" }}>
        <div style={{ display: "flex", justifyContent: "center", gap: 40, flexWrap: "wrap" }}>
          {[{ num: "12+", label: "Stocks Tracked" }, { num: "Real-Time", label: "Live Market Data" }, { num: "AI-Powered", label: "Signals & Analysis" }, { num: "7 Days", label: "Free Trial" }].map((s, i) => (
            <div key={i} style={{ textAlign: "center" }}>
              <div style={{ color: "#ffd740", fontSize: 24, fontWeight: 900 }}>{s.num}</div>
              <div style={{ color: "#8899bb", fontSize: 12, marginTop: 4 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Pricing Section */}
      <div style={{ padding: "60px 24px", maxWidth: 700, margin: "0 auto" }}>
        <h3 style={{ textAlign: "center", color: "#ffd740", fontSize: 18, fontWeight: 800, marginBottom: 32, textTransform: "uppercase", letterSpacing: 2 }}>
          Choose Your Plan
        </h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 20 }}>
          {/* Monthly */}
          <div style={{ background: "#0d1f3c", borderRadius: 20, padding: "32px 24px", border: "1px solid #1e2d4a", textAlign: "center" }}>
            <div style={{ color: "#8899bb", fontSize: 13, fontWeight: 700, marginBottom: 8, textTransform: "uppercase" }}>Monthly</div>
            <div style={{ color: "#fff", fontSize: 36, fontWeight: 900, marginBottom: 4 }}>$19.99<span style={{ fontSize: 14, fontWeight: 400, color: "#8899bb" }}>/mo</span></div>
            <div style={{ color: "#00c853", fontSize: 12, marginBottom: 20 }}>7-day free trial included</div>
            {["Live charts & AI signals", "GPT-4 analysis on demand", "Options insights", "Hidden Gems picks", "Cancel anytime"].map((f, i) => (
              <div key={i} style={{ color: "#ccd6f6", fontSize: 13, padding: "6px 0", borderBottom: "1px solid #1e2d4a", textAlign: "left" }}>✓ {f}</div>
            ))}
            <a href="https://buy.stripe.com/aFaaEYaligq6a0G7Zs3VC02" target="_blank" rel="noreferrer"
              style={{ display: "block", marginTop: 24, background: "linear-gradient(90deg, #ffd740, #ffab00)", color: "#000", fontWeight: 900, fontSize: 15, padding: "14px", borderRadius: 50, textDecoration: "none" }}>
              Start Free Trial
            </a>
          </div>
          {/* Annual */}
          <div style={{ background: "linear-gradient(135deg, #0d2540, #0d1f3c)", borderRadius: 20, padding: "32px 24px", border: "2px solid #ffd740", textAlign: "center", position: "relative" }}>
            <div style={{ position: "absolute", top: -14, left: "50%", transform: "translateX(-50%)", background: "linear-gradient(90deg, #00c853, #1de9b6)", color: "#000", fontSize: 11, fontWeight: 900, padding: "4px 16px", borderRadius: 20, whiteSpace: "nowrap" }}>
              🔥 BEST VALUE
            </div>
            <div style={{ color: "#ffd740", fontSize: 13, fontWeight: 700, marginBottom: 8, textTransform: "uppercase" }}>Annual</div>
            <div style={{ color: "#fff", fontSize: 36, fontWeight: 900, marginBottom: 4 }}>$99.95<span style={{ fontSize: 14, fontWeight: 400, color: "#8899bb" }}>/yr</span></div>
            <div style={{ color: "#00c853", fontSize: 12, marginBottom: 20 }}>Just $8.33/month — Save $140!</div>
            {["Everything in Monthly", "Live charts & AI signals", "GPT-4 analysis on demand", "Options insights", "Hidden Gems picks"].map((f, i) => (
              <div key={i} style={{ color: "#ccd6f6", fontSize: 13, padding: "6px 0", borderBottom: "1px solid #1e2d4a", textAlign: "left" }}>✓ {f}</div>
            ))}
            <a href="https://buy.stripe.com/eVq28sc9q1vcdcSfrU3VC03" target="_blank" rel="noreferrer"
              style={{ display: "block", marginTop: 24, background: "linear-gradient(90deg, #ffd740, #ffab00)", color: "#000", fontWeight: 900, fontSize: 15, padding: "14px", borderRadius: 50, textDecoration: "none" }}>
              Get Annual Plan
            </a>
          </div>
        </div>
      </div>

      {/* FAQ Section */}
      <div style={{ padding: "20px 24px 60px", maxWidth: 700, margin: "0 auto" }}>
        <h3 style={{ textAlign: "center", color: "#ffd740", fontSize: 18, fontWeight: 800, marginBottom: 32, textTransform: "uppercase", letterSpacing: 2 }}>
          Frequently Asked Questions
        </h3>
        {[
          {
            q: "How does the 7-day free trial work?",
            a: "Start your trial today — no charge for the first 7 days. You get full access to all features: live charts, AI analysis, buy/sell signals, options insights, and more. After 7 days, your subscription begins at $19.99/month."
          },
          {
            q: "How do I log in after subscribing?",
            a: "After subscribing via Stripe, visit the app and click 'Already a member? Login →' then create your account using the same email you used at checkout. Your account gives you full access to the platform."
          },
          {
            q: "Can I cancel anytime?",
            a: "Yes! Cancel anytime — no questions asked. If you cancel during your free trial, you won't be charged at all. If you cancel after billing starts, you keep access until the end of your billing period."
          },
          {
            q: "What payment methods are accepted?",
            a: "We accept all major credit and debit cards (Visa, Mastercard, American Express, Discover) through our secure Stripe payment system. Your payment information is never stored on our servers."
          },
          {
            q: "Is this financial advice?",
            a: "No. MarketPulse AI provides market data, AI-generated analysis, and trading signals for educational purposes only. Always do your own research and consult a licensed financial advisor before making investment decisions."
          },
          {
            q: "What is the annual plan and how does it work?",
            a: "The annual plan gives you full access to MarketPulse AI for $99.95/year — that's just $8.33/month, saving you over $140 compared to the monthly plan. You're billed once per year. Cancel anytime before renewal."
          },
        ].map((item, i) => <FAQItem key={i} q={item.q} a={item.a} />)}
      </div>

      {/* Footer */}
      <div style={{ background: "#0d1f3c", borderTop: "1px solid #1e2d4a", padding: "32px 24px", textAlign: "center" }}>
        <div style={{ fontSize: 28, marginBottom: 8 }}>👑</div>
        <div style={{ color: "#ffd740", fontWeight: 900, fontSize: 16, marginBottom: 4 }}>MarketPulse AI</div>
        <div style={{ color: "#8899bb", fontSize: 12, marginBottom: 16 }}>Professional Market Intelligence Platform</div>
        <div style={{ color: "#8899bb", fontSize: 11 }}>
          Built by <span style={{ color: "#ffd740" }}>Giftay Kingston</span> — AI Deployment Strategist & Specialist<br />
          <span style={{ color: "#445566" }}>© 2024 The Freedom & Safety Movement. For educational purposes only.</span>
        </div>
      </div>

    </div>
  );
}
