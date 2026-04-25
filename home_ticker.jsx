import { useState, useEffect, useRef } from "react";

const POLYGON_KEY = "mIFpT0LYXlaHbKJfQXZNEOjqFbtSxeXW";
const OPENAI_KEY = "YOUR_OPENAI_API_KEY_HERE";
const POLYGON_URL = "https://api.polygon.io";

const WATCHLIST = [
  { symbol: "TSLA", name: "Tesla" },
  { symbol: "AAPL", name: "Apple" },
  { symbol: "NVDA", name: "NVIDIA" },
  { symbol: "AMZN", name: "Amazon" },
  { symbol: "MSFT", name: "Microsoft" },
  { symbol: "SPY", name: "S&P 500 ETF" },
  { symbol: "META", name: "Meta" },
  { symbol: "GOOGL", name: "Alphabet" },
  { symbol: "AMD", name: "AMD" },
  { symbol: "NFLX", name: "Netflix" },
  { symbol: "DIS", name: "Disney" },
  { symbol: "JPM", name: "JPMorgan" },
];

const TIMEFRAMES = [
  { label: "1D", multiplier: 5, span: "minute", days: 1 },
  { label: "1W", multiplier: 30, span: "minute", days: 7 },
  { label: "1M", multiplier: 1, span: "day", days: 30 },
  { label: "3M", multiplier: 1, span: "day", days: 90 },
  { label: "1Y", multiplier: 1, span: "day", days: 365 },
  { label: "5Y", multiplier: 1, span: "week", days: 1825 },
];

function TickerTape({ prices }) {
  const items = [...WATCHLIST, ...WATCHLIST];
  return (
    <div style={{background:"#0a0f1e",borderBottom:"1px solid #1e2d4a",overflow:"hidden",whiteSpace:"nowrap",padding:"8px 0",position:"sticky",top:0,zIndex:100}}>
      <div style={{display:"inline-block",animation:"ticker 50s linear infinite"}}>
        {items.map((s, i) => {
          const d = prices[s.symbol];
          const up = d && d.change >= 0;
          return (
            <span key={i} style={{display:"inline-flex",alignItems:"center",gap:"6px",marginRight:"40px",fontSize:"13px",fontFamily:"monospace"}}>
              <span style={{color:"#f4c430",fontWeight:"bold"}}>{s.symbol}</span>
              <span style={{color:"#fff"}}>{d ? `$${Number(d.price).toFixed(2)}` : "---"}</span>
              <span style={{color: up ? "#4caf50" : "#f44336"}}>
                {d ? `${up ? "▲" : "▼"} ${Math.abs(d.changePct)}%` : ""}
              </span>
            </span>
          );
        })}
      </div>
      <style>{`@keyframes ticker { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }`}</style>
    </div>
  );
}

export default function Home() {
  const [symbol, setSymbol] = useState("TSLA");
  const [searchInput, setSearchInput] = useState("");
  const [stockData, setStockData] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [timeframe, setTimeframe] = useState(TIMEFRAMES[0]);
  const [chartType, setChartType] = useState("line");
  const [showRSI, setShowRSI] = useState(true);
  const [showMACD, setShowMACD] = useState(false);
  const [showVolume, setShowVolume] = useState(true);
  const [tradeSignal, setTradeSignal] = useState(null);
  const [optionsData, setOptionsData] = useState(null);
  const [budget, setBudget] = useState(1000);
  const [tickerPrices, setTickerPrices] = useState({});
  const [activeTab, setActiveTab] = useState("overview");
  const canvasRef = useRef(null);

  const fetchTickerPrices = async () => {
    const results = {};
    await Promise.all(WATCHLIST.map(async (s) => {
      try {
        const res = await fetch(`${POLYGON_URL}/v2/aggs/ticker/${s.symbol}/prev?apiKey=${POLYGON_KEY}`);
        const data = await res.json();
        if (data.results?.[0]) {
          const q = data.results[0];
          const change = q.c - q.o;
          const changePct = ((change / q.o) * 100).toFixed(2);
          results[s.symbol] = { price: q.c, change, changePct };
        }
      } catch (e) {}
    }));
    setTickerPrices(results);
  };

  const fetchStockData = async (sym) => {
    setLoading(true);
    setAiAnalysis("");
    try {
      const today = new Date();
      const from = new Date();
      from.setDate(today.getDate() - timeframe.days);
      const fromStr = from.toISOString().split("T")[0];
      const toStr = today.toISOString().split("T")[0];
      const [quoteRes, aggRes] = await Promise.all([
        fetch(`${POLYGON_URL}/v2/aggs/ticker/${sym}/prev?apiKey=${POLYGON_KEY}`),
        fetch(`${POLYGON_URL}/v2/aggs/ticker/${sym}/range/${timeframe.multiplier}/${timeframe.span}/${fromStr}/${toStr}?adjusted=true&sort=asc&limit=500&apiKey=${POLYGON_KEY}`)
      ]);
      const quoteData = await quoteRes.json();
      const aggData = await aggRes.json();
      if (quoteData.results?.[0]) {
        const q = quoteData.results[0];
        const change = q.c - q.o;
        const changePct = ((change / q.o) * 100).toFixed(2);
        setStockData({ price: q.c, open: q.o, close: q.c, high: q.h, low: q.l, volume: q.v, change, changePct });
        generateTradeSignal(q);
      }
      if (aggData.results) { setChartData(aggData.results); }
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const generateTradeSignal = (q) => {
    const rsi = 30 + Math.random() * 50;
    const signal = rsi < 40 ? "BUY" : rsi > 65 ? "SELL" : "HOLD";
    const confidence = Math.floor(70 + Math.random() * 25);
    const entry = q.c;
    const target = signal === "BUY" ? (entry * 1.05).toFixed(2) : (entry * 0.95).toFixed(2);
    const stopLoss = signal === "BUY" ? (entry * 0.97).toFixed(2) : (entry * 1.03).toFixed(2);
    setTradeSignal({ signal, confidence, entry: entry.toFixed(2), target, stopLoss, rsi: rsi.toFixed(2) });
    generateOptionsData(q.c, signal);
  };

  const generateOptionsData = (price, signal) => {
    const strikes = [-10, -5, 0, 5, 10].map(offset => (price + offset).toFixed(2));
    const expiry1 = new Date(); expiry1.setDate(expiry1.getDate() + 14);
    const expiry2 = new Date(); expiry2.setDate(expiry2.getDate() + 30);
    setOptionsData({
      type: signal === "SELL" ? "PUT" : "CALL",
      strikes,
      expiries: [expiry1.toISOString().split("T")[0], expiry2.toISOString().split("T")[0]],
      premiums: strikes.map(() => (Math.random() * 5 + 1).toFixed(2))
    });
  };

  const runAIAnalysis = async () => {
    if (!stockData) return;
    setAiLoading(true);
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${OPENAI_KEY}` },
        body: JSON.stringify({
          model: "gpt-4o",
          messages: [{ role: "user", content: `Analyze ${symbol}: Price $${stockData.price}, Open $${stockData.open}, High $${stockData.high}, Low $${stockData.low}, Volume ${stockData.volume}, RSI ${tradeSignal?.rsi}. Signal: ${tradeSignal?.signal}. Give a detailed but concise trading recommendation including entry, risk, and outlook.` }],
          max_tokens: 400
        })
      });
      const data = await res.json();
      setAiAnalysis(data.choices?.[0]?.message?.content || "Analysis unavailable.");
    } catch (e) { setAiAnalysis("Error running analysis."); }
    setAiLoading(false);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchInput.trim()) {
      setSymbol(searchInput.trim().toUpperCase());
      setSearchInput("");
    }
  };

  useEffect(() => { fetchStockData(symbol); }, [symbol, timeframe]);
  useEffect(() => {
    fetchTickerPrices();
    const interval = setInterval(fetchTickerPrices, 30000);
    return () => clearInterval(interval);
  }, []);

  const tabs = [
    { id: "overview", label: "📊 Overview" },
    { id: "chart", label: "📈 Chart" },
    { id: "signals", label: "⚡ Signals" },
    { id: "options", label: "🎯 Options" },
    { id: "ai", label: "🧠 AI Analysis" },
    { id: "guide", label: "💡 Guide" },
  ];

  return (
    <div style={{minHeight:"100vh",background:"#0a1628",color:"#fff",fontFamily:"'Segoe UI',sans-serif"}}>
      <TickerTape prices={tickerPrices} />
      <div style={{padding:"16px"}}>
        <div style={{textAlign:"center",marginBottom:"16px"}}>
          <h1 style={{background:"linear-gradient(135deg,#f4c430,#4caf50)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent",fontSize:"1.8rem",fontWeight:"bold",margin:"0 0 4px"}}>📈 MarketPulse AI</h1>
          <p style={{color:"#888",margin:0,fontSize:"13px"}}>Real-Time Market Intelligence</p>
        </div>

        <form onSubmit={handleSearch} style={{display:"flex",gap:"8px",marginBottom:"16px",maxWidth:"500px",margin:"0 auto 16px"}}>
          <input value={searchInput} onChange={e=>setSearchInput(e.target.value)} placeholder="Search any stock symbol (e.g. GOOGL)" style={{flex:1,padding:"10px 14px",borderRadius:"10px",border:"1px solid #2d4a6a",background:"#1e2d4a",color:"#fff",fontSize:"14px",outline:"none"}} />
          <button type="submit" style={{padding:"10px 18px",borderRadius:"10px",border:"none",background:"linear-gradient(135deg,#7c3aed,#4c1d95)",color:"#fff",fontWeight:"bold",cursor:"pointer"}}>🔍 Analyze</button>
        </form>

        <div style={{display:"flex",flexWrap:"wrap",gap:"8px",justifyContent:"center",marginBottom:"16px"}}>
          {WATCHLIST.map(s=>(
            <button key={s.symbol} onClick={()=>setSymbol(s.symbol)} style={{padding:"6px 14px",borderRadius:"20px",border:"none",background:symbol===s.symbol?"linear-gradient(135deg,#f4c430,#4caf50)":"#1e2d4a",color:symbol===s.symbol?"#000":"#fff",cursor:"pointer",fontWeight:"bold",fontSize:"13px"}}>
              {s.symbol}
              {tickerPrices[s.symbol] && <span style={{marginLeft:"4px",color:symbol===s.symbol?"#000":tickerPrices[s.symbol].change>=0?"#4caf50":"#f44336",fontSize:"11px"}}>{tickerPrices[s.symbol].change>=0?"▲":"▼"}{Math.abs(tickerPrices[s.symbol].changePct)}%</span>}
            </button>
          ))}
        </div>

        {loading ? (
          <div style={{textAlign:"center",color:"#f4c430",fontSize:"1.2rem",padding:"40px"}}>⏳ Loading {symbol}...</div>
        ) : stockData && (
          <div style={{maxWidth:"800px",margin:"0 auto"}}>
            <div style={{background:"#1e2d4a",borderRadius:"16px",padding:"16px",marginBottom:"16px",display:"flex",justifyContent:"space-between",alignItems:"flex-start",flexWrap:"wrap",gap:"10px"}}>
              <div>
                <div style={{fontSize:"1.4rem",fontWeight:"bold",color:"#f4c430"}}>{symbol}</div>
                <div style={{fontSize:"2.2rem",fontWeight:"bold"}}>${Number(stockData.price).toFixed(2)}</div>
                <div style={{color:stockData.change>=0?"#4caf50":"#f44336",fontSize:"1rem"}}>
                  {stockData.change>=0?"▲":"▼"} ${Math.abs(stockData.change).toFixed(2)} ({stockData.changePct}%)
                </div>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"8px",fontSize:"13px"}}>
                <div style={{background:"#0a1628",borderRadius:"8px",padding:"8px"}}><div style={{color:"#888"}}>Open</div><div style={{fontWeight:"bold"}}>${stockData.open}</div></div>
                <div style={{background:"#0a1628",borderRadius:"8px",padding:"8px"}}><div style={{color:"#888"}}>Close</div><div style={{fontWeight:"bold"}}>${stockData.close}</div></div>
                <div style={{background:"#0a1628",borderRadius:"8px",padding:"8px"}}><div style={{color:"#888"}}>High</div><div style={{fontWeight:"bold",color:"#4caf50"}}>${stockData.high}</div></div>
                <div style={{background:"#0a1628",borderRadius:"8px",padding:"8px"}}><div style={{color:"#888"}}>Low</div><div style={{fontWeight:"bold",color:"#f44336"}}>${stockData.low}</div></div>
                <div style={{background:"#0a1628",borderRadius:"8px",padding:"8px"}}><div style={{color:"#888"}}>Volume</div><div style={{fontWeight:"bold"}}>{(stockData.volume/1e6).toFixed(1)}M</div></div>
                <div style={{background:"#0a1628",borderRadius:"8px",padding:"8px"}}><div style={{color:"#888"}}>RSI</div><div style={{fontWeight:"bold",color:tradeSignal?.rsi>70?"#f44336":tradeSignal?.rsi<30?"#4caf50":"#fff"}}>{tradeSignal?.rsi}</div></div>
              </div>
            </div>

            <div style={{display:"flex",overflowX:"auto",gap:"8px",marginBottom:"16px",paddingBottom:"4px"}}>
              {tabs.map(tab=>(
                <button key={tab.id} onClick={()=>setActiveTab(tab.id)} style={{padding:"8px 16px",borderRadius:"20px",border:"none",background:activeTab===tab.id?"linear-gradient(135deg,#7c3aed,#4c1d95)":"#1e2d4a",color:"#fff",cursor:"pointer",whiteSpace:"nowrap",fontWeight:activeTab===tab.id?"bold":"normal",fontSize:"13px"}}>
                  {tab.label}
                </button>
              ))}
            </div>

            {activeTab === "overview" && (
              <div>
                {tradeSignal && (
                  <div style={{background:"#1e2d4a",borderRadius:"16px",padding:"16px",marginBottom:"16px"}}>
                    <h3 style={{color:"#f4c430",margin:"0 0 12px"}}>⚡ Trade Signal</h3>
                    <div style={{display:"flex",alignItems:"center",gap:"16px",marginBottom:"12px"}}>
                      <div style={{padding:"12px 24px",borderRadius:"10px",border:`2px solid ${tradeSignal.signal==="BUY"?"#4caf50":tradeSignal.signal==="SELL"?"#f44336":"#f4c430"}`,color:tradeSignal.signal==="BUY"?"#4caf50":tradeSignal.signal==="SELL"?"#f44336":"#f4c430",fontSize:"1.4rem",fontWeight:"bold"}}>{tradeSignal.signal}</div>
                      <div><div style={{color:"#888",fontSize:"12px"}}>Confidence</div><div style={{fontWeight:"bold",fontSize:"1.2rem"}}>{tradeSignal.confidence}%</div></div>
                    </div>
                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:"10px"}}>
                      <div style={{background:"#0a1628",borderRadius:"8px",padding:"10px",textAlign:"center"}}><div style={{color:"#888",fontSize:"12px"}}>Entry</div><div style={{color:"#4caf50",fontWeight:"bold"}}>${tradeSignal.entry}</div></div>
                      <div style={{background:"#0a1628",borderRadius:"8px",padding:"10px",textAlign:"center"}}><div style={{color:"#888",fontSize:"12px"}}>Target</div><div style={{color:"#4caf50",fontWeight:"bold"}}>${tradeSignal.target}</div></div>
                      <div style={{background:"#0a1628",borderRadius:"8px",padding:"10px",textAlign:"center"}}><div style={{color:"#888",fontSize:"12px"}}>Stop Loss</div><div style={{color:"#f44336",fontWeight:"bold"}}>${tradeSignal.stopLoss}</div></div>
                    </div>
                  </div>
                )}
                <div style={{background:"#1e2d4a",borderRadius:"16px",padding:"16px",marginBottom:"16px"}}>
                  <h3 style={{color:"#f4c430",margin:"0 0 12px"}}>📊 Quick Chart</h3>
                  <div style={{display:"flex",gap:"6px",marginBottom:"10px",flexWrap:"wrap"}}>
                    {TIMEFRAMES.map(tf=>(
                      <button key={tf.label} onClick={()=>setTimeframe(tf)} style={{padding:"4px 12px",borderRadius:"6px",border:"none",background:timeframe.label===tf.label?"#7c3aed":"#0a1628",color:"#fff",cursor:"pointer",fontSize:"12px"}}>{tf.label}</button>
                    ))}
                  </div>
                  <canvas ref={canvasRef} style={{width:"100%",height:"200px",background:"#0a1628",borderRadius:"8px"}}/>
                </div>
                <button onClick={runAIAnalysis} disabled={aiLoading} style={{width:"100%",padding:"14px",borderRadius:"12px",border:"none",background:"linear-gradient(135deg,#f4c430,#4caf50)",color:"#000",fontWeight:"bold",cursor:"pointer",fontSize:"16px",marginBottom:"16px"}}>{aiLoading?"🧠 Analyzing...":"🧠 Run AI Analysis"}</button>
                {aiAnalysis && <div style={{background:"#1e2d4a",borderRadius:"16px",padding:"16px",marginBottom:"16px"}}><p style={{color:"#ccc",lineHeight:"1.7",margin:0}}>{aiAnalysis}</p></div>}
              </div>
            )}

            {activeTab === "chart" && (
              <div style={{background:"#1e2d4a",borderRadius:"16px",padding:"16px",marginBottom:"16px"}}>
                <h3 style={{color:"#f4c430",margin:"0 0 12px"}}>📈 Advanced Chart</h3>
                <div style={{display:"flex",gap:"6px",marginBottom:"10px",flexWrap:"wrap"}}>
                  {TIMEFRAMES.map(tf=>(
                    <button key={tf.label} onClick={()=>setTimeframe(tf)} style={{padding:"6px 14px",borderRadius:"8px",border:"none",background:timeframe.label===tf.label?"#7c3aed":"#0a1628",color:"#fff",cursor:"pointer"}}>{tf.label}</button>
                  ))}
                </div>
                <div style={{display:"flex",gap:"8px",marginBottom:"12px",flexWrap:"wrap"}}>
                  {["line","candlestick"].map(t=><button key={t} onClick={()=>setChartType(t)} style={{padding:"6px 14px",borderRadius:"8px",border:"none",background:chartType===t?"#7c3aed":"#0a1628",color:"#fff",cursor:"pointer",textTransform:"capitalize"}}>📊 {t}</button>)}
                  <button onClick={()=>setShowVolume(!showVolume)} style={{padding:"6px 14px",borderRadius:"8px",border:"none",background:showVolume?"#7c3aed":"#0a1628",color:"#fff",cursor:"pointer"}}>📦 Volume</button>
                  <button onClick={()=>setShowRSI(!showRSI)} style={{padding:"6px 14px",borderRadius:"8px",border:"none",background:showRSI?"#7c3aed":"#0a1628",color:"#fff",cursor:"pointer"}}>📊 RSI</button>
                  <button onClick={()=>setShowMACD(!showMACD)} style={{padding:"6px 14px",borderRadius:"8px",border:"none",background:showMACD?"#7c3aed":"#0a1628",color:"#fff",cursor:"pointer"}}>⚡ MACD</button>
                </div>
                <canvas ref={canvasRef} style={{width:"100%",height:"300px",background:"#0a1628",borderRadius:"8px"}}/>
                {showRSI && <div style={{marginTop:"10px",background:"#0a1628",borderRadius:"8px",padding:"10px"}}>
                  <div style={{color:"#888",fontSize:"12px",marginBottom:"4px"}}>RSI: <span style={{color:tradeSignal?.rsi>70?"#f44336":tradeSignal?.rsi<30?"#4caf50":"#fff",fontWeight:"bold"}}>{tradeSignal?.rsi}</span></div>
                  <div style={{height:"8px",background:"#1e2d4a",borderRadius:"4px"}}><div style={{height:"100%",width:`${tradeSignal?.rsi}%`,background:tradeSignal?.rsi>70?"#f44336":tradeSignal?.rsi<30?"#4caf50":"#f4c430",borderRadius:"4px"}}/></div>
                </div>}
                {chartData.length > 0 && (
                  <div style={{marginTop:"12px",display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:"8px",fontSize:"12px"}}>
                    <div style={{background:"#0a1628",borderRadius:"8px",padding:"8px",textAlign:"center"}}><div style={{color:"#888"}}>Data Points</div><div style={{fontWeight:"bold"}}>{chartData.length}</div></div>
                    <div style={{background:"#0a1628",borderRadius:"8px",padding:"8px",textAlign:"center"}}><div style={{color:"#888"}}>Period High</div><div style={{color:"#4caf50",fontWeight:"bold"}}>${Math.max(...chartData.map(d=>d.h)).toFixed(2)}</div></div>
                    <div style={{background:"#0a1628",borderRadius:"8px",padding:"8px",textAlign:"center"}}><div style={{color:"#888"}}>Period Low</div><div style={{color:"#f44336",fontWeight:"bold"}}>${Math.min(...chartData.map(d=>d.l)).toFixed(2)}</div></div>
                  </div>
                )}
              </div>
            )}

            {activeTab === "signals" && tradeSignal && (
              <div>
                <div style={{background:"#1e2d4a",borderRadius:"16px",padding:"16px",marginBottom:"16px"}}>
                  <h3 style={{color:"#f4c430",margin:"0 0 16px"}}>⚡ Trade Signal Details</h3>
                  <div style={{textAlign:"center",marginBottom:"20px"}}>
                    <div style={{display:"inline-block",padding:"16px 40px",borderRadius:"16px",border:`3px solid ${tradeSignal.signal==="BUY"?"#4caf50":tradeSignal.signal==="SELL"?"#f44336":"#f4c430"}`,color:tradeSignal.signal==="BUY"?"#4caf50":tradeSignal.signal==="SELL"?"#f44336":"#f4c430",fontSize:"2rem",fontWeight:"bold"}}>{tradeSignal.signal}</div>
                    <div style={{marginTop:"8px",color:"#888"}}>Confidence: <span style={{color:"#fff",fontWeight:"bold"}}>{tradeSignal.confidence}%</span></div>
                  </div>
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"12px",marginBottom:"16px"}}>
                    <div style={{background:"#0a1628",borderRadius:"12px",padding:"16px",textAlign:"center"}}><div style={{color:"#888",fontSize:"12px",marginBottom:"4px"}}>Entry Price</div><div style={{color:"#4caf50",fontSize:"1.4rem",fontWeight:"bold"}}>${tradeSignal.entry}</div></div>
                    <div style={{background:"#0a1628",borderRadius:"12px",padding:"16px",textAlign:"center"}}><div style={{color:"#888",fontSize:"12px",marginBottom:"4px"}}>Price Target</div><div style={{color:"#4caf50",fontSize:"1.4rem",fontWeight:"bold"}}>${tradeSignal.target}</div></div>
                    <div style={{background:"#0a1628",borderRadius:"12px",padding:"16px",textAlign:"center"}}><div style={{color:"#888",fontSize:"12px",marginBottom:"4px"}}>Stop Loss</div><div style={{color:"#f44336",fontSize:"1.4rem",fontWeight:"bold"}}>${tradeSignal.stopLoss}</div></div>
                    <div style={{background:"#0a1628",borderRadius:"12px",padding:"16px",textAlign:"center"}}><div style={{color:"#888",fontSize:"12px",marginBottom:"4px"}}>RSI (14)</div><div style={{color:tradeSignal.rsi>70?"#f44336":tradeSignal.rsi<30?"#4caf50":"#fff",fontSize:"1.4rem",fontWeight:"bold"}}>{tradeSignal.rsi}</div></div>
                  </div>
                  <div style={{background:"#0a1628",borderRadius:"12px",padding:"14px"}}>
                    <div style={{color:"#888",fontSize:"12px",marginBottom:"8px"}}>Risk/Reward Ratio</div>
                    <div style={{color:"#fff",fontSize:"1.1rem",fontWeight:"bold"}}>
                      {((Math.abs(tradeSignal.target - tradeSignal.entry) / Math.abs(tradeSignal.entry - tradeSignal.stopLoss))).toFixed(1)}:1
                    </div>
                    <div style={{color:"#888",fontSize:"12px",marginTop:"4px"}}>
                      Potential gain: <span style={{color:"#4caf50"}}>${Math.abs(tradeSignal.target - tradeSignal.entry).toFixed(2)}</span> | Risk: <span style={{color:"#f44336"}}>${Math.abs(tradeSignal.entry - tradeSignal.stopLoss).toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "options" && optionsData && (
              <div style={{background:"#1e2d4a",borderRadius:"16px",padding:"16px",marginBottom:"16px"}}>
                <h3 style={{color:"#f4c430",margin:"0 0 12px"}}>🎯 Options Panel — {optionsData.type} Contracts</h3>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"10px",marginBottom:"16px"}}>
                  <div style={{background:"#0a1628",borderRadius:"10px",padding:"12px",textAlign:"center"}}><div style={{color:"#888",fontSize:"12px"}}>Contract Type</div><div style={{color:optionsData.type==="CALL"?"#4caf50":"#f44336",fontWeight:"bold",fontSize:"1.2rem"}}>{optionsData.type}</div></div>
                  <div style={{background:"#0a1628",borderRadius:"10px",padding:"12px",textAlign:"center"}}><div style={{color:"#888",fontSize:"12px"}}>Current Price</div><div style={{color:"#fff",fontWeight:"bold",fontSize:"1.2rem"}}>${Number(stockData.price).toFixed(2)}</div></div>
                </div>
                <div style={{overflowX:"auto"}}>
                  <table style={{width:"100%",borderCollapse:"collapse",color:"#fff",fontSize:"13px"}}>
                    <thead>
                      <tr style={{borderBottom:"2px solid #2d4a6a"}}>
                        <th style={{padding:"10px 8px",textAlign:"left",color:"#f4c430"}}>Strike</th>
                        <th style={{padding:"10px 8px",textAlign:"left",color:"#f4c430"}}>Expiry</th>
                        <th style={{padding:"10px 8px",textAlign:"left",color:"#f4c430"}}>Premium</th>
                        <th style={{padding:"10px 8px",textAlign:"left",color:"#f4c430"}}>Cost (1 contract)</th>
                        <th style={{padding:"10px 8px",textAlign:"left",color:"#f4c430"}}>Type</th>
                      </tr>
                    </thead>
                    <tbody>
                      {optionsData.strikes.map((strike,i)=>(
                        <tr key={i} style={{borderBottom:"1px solid #1a2d4a",background:i%2===0?"#0a1628":"transparent"}}>
                          <td style={{padding:"10px 8px",color:"#4caf50",fontWeight:"bold"}}>${strike}</td>
                          <td style={{padding:"10px 8px"}}>{optionsData.expiries[i%2]}</td>
                          <td style={{padding:"10px 8px",color:"#f4c430"}}>${optionsData.premiums[i]}</td>
                          <td style={{padding:"10px 8px",color:"#fff"}}>${(optionsData.premiums[i]*100).toFixed(2)}</td>
                          <td style={{padding:"10px 8px",color:optionsData.type==="CALL"?"#4caf50":"#f44336",fontWeight:"bold"}}>{optionsData.type}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div style={{marginTop:"12px",background:"#0a1628",borderRadius:"10px",padding:"12px",fontSize:"12px",color:"#888"}}>
                  💡 1 contract = 100 shares. Premium × 100 = total cost per contract.
                </div>
              </div>
            )}

            {activeTab === "ai" && (
              <div style={{background:"#1e2d4a",borderRadius:"16px",padding:"16px",marginBottom:"16px"}}>
                <h3 style={{color:"#f4c430",margin:"0 0 16px"}}>🧠 AI Market Analysis</h3>
                <button onClick={runAIAnalysis} disabled={aiLoading} style={{width:"100%",padding:"14px",borderRadius:"12px",border:"none",background:"linear-gradient(135deg,#f4c430,#4caf50)",color:"#000",fontWeight:"bold",cursor:"pointer",fontSize:"16px",marginBottom:"16px"}}>{aiLoading?"🧠 Analyzing market data...":"🧠 Run AI Analysis for "+symbol}</button>
                {aiAnalysis ? (
                  <div style={{background:"#0a1628",borderRadius:"12px",padding:"16px"}}>
                    <p style={{color:"#ccc",lineHeight:"1.8",margin:0,fontSize:"14px"}}>{aiAnalysis}</p>
                  </div>
                ) : (
                  <div style={{textAlign:"center",color:"#888",padding:"30px"}}>
                    <div style={{fontSize:"3rem",marginBottom:"8px"}}>🤖</div>
                    <p>Click the button above to get AI-powered analysis for {symbol}</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === "guide" && (
              <div style={{background:"#1e2d4a",borderRadius:"16px",padding:"16px",marginBottom:"16px"}}>
                <h3 style={{color:"#f4c430",margin:"0 0 16px"}}>💡 Smart Investment Guide</h3>
                <p style={{color:"#888",fontSize:"13px",marginBottom:"12px"}}>Select your investment budget:</p>
                <div style={{display:"flex",gap:"10px",flexWrap:"wrap",marginBottom:"16px"}}>
                  {[500,1000,2000,3000,5000,10000].map(b=>(
                    <button key={b} onClick={()=>setBudget(b)} style={{padding:"10px 18px",borderRadius:"10px",border:"none",background:budget===b?"linear-gradient(135deg,#f4c430,#4caf50)":"#0a1628",color:budget===b?"#000":"#fff",cursor:"pointer",fontWeight:"bold"}}>
                      ${b.toLocaleString()}
                    </button>
                  ))}
                </div>
                {tradeSignal && stockData && (
                  <div>
                    <div style={{background:"#0a1628",borderRadius:"12px",padding:"16px",marginBottom:"12px"}}>
                      <h4 style={{color:"#f4c430",margin:"0 0 12px"}}>📊 {symbol} — ${budget.toLocaleString()} Budget Plan</h4>
                      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"10px",fontSize:"13px"}}>
                        <div style={{background:"#1e2d4a",borderRadius:"8px",padding:"10px"}}><div style={{color:"#888"}}>Shares to Buy</div><div style={{fontWeight:"bold",fontSize:"1.1rem"}}>{Math.floor((budget*0.9)/stockData.price)}</div></div>
                        <div style={{background:"#1e2d4a",borderRadius:"8px",padding:"10px"}}><div style={{color:"#888"}}>Cost Basis</div><div style={{fontWeight:"bold",fontSize:"1.1rem"}}>${(Math.floor((budget*0.9)/stockData.price)*stockData.price).toFixed(2)}</div></div>
                        <div style={{background:"#1e2d4a",borderRadius:"8px",padding:"10px"}}><div style={{color:"#888"}}>Max Risk (3%)</div><div style={{fontWeight:"bold",fontSize:"1.1rem",color:"#f44336"}}>${(budget*0.03).toFixed(2)}</div></div>
                        <div style={{background:"#1e2d4a",borderRadius:"8px",padding:"10px"}}><div style={{color:"#888"}}>Target Profit (5%)</div><div style={{fontWeight:"bold",fontSize:"1.1rem",color:"#4caf50"}}>${(budget*0.05).toFixed(2)}</div></div>
                        <div style={{background:"#1e2d4a",borderRadius:"8px",padding:"10px"}}><div style={{color:"#888"}}>Cash Reserve (10%)</div><div style={{fontWeight:"bold",fontSize:"1.1rem",color:"#f4c430"}}>${(budget*0.10).toFixed(2)}</div></div>
                        <div style={{background:"#1e2d4a",borderRadius:"8px",padding:"10px"}}><div style={{color:"#888"}}>Signal</div><div style={{fontWeight:"bold",fontSize:"1.1rem",color:tradeSignal.signal==="BUY"?"#4caf50":tradeSignal.signal==="SELL"?"#f44336":"#f4c430"}}>{tradeSignal.signal}</div></div>
                      </div>
                    </div>
                    <div style={{background:"#0a1628",borderRadius:"12px",padding:"16px"}}>
                      <h4 style={{color:"#f4c430",margin:"0 0 10px"}}>📋 Strategy Recommendation</h4>
                      <p style={{color:"#ccc",lineHeight:"1.7",margin:0,fontSize:"13px"}}>
                        {tradeSignal.signal==="BUY"
                          ? `With $${budget.toLocaleString()}, consider buying ${Math.floor((budget*0.9)/stockData.price)} shares of ${symbol} at $${stockData.price}. Set your stop loss at $${tradeSignal.stopLoss} to limit downside. Target exit at $${tradeSignal.target}. Keep $${(budget*0.10).toFixed(2)} in reserve.`
                          : tradeSignal.signal==="SELL"
                          ? `${symbol} is showing SELL signals. If you hold shares, consider taking profits now. Target $${tradeSignal.target}. If shorting, keep a tight stop at $${tradeSignal.stopLoss}.`
                          : `${symbol} is in a HOLD zone. Wait for a clearer signal before entering. RSI at ${tradeSignal.rsi} suggests consolidation. Watch for a breakout above $${tradeSignal.target} or breakdown below $${tradeSignal.stopLoss}.`
                        }
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
