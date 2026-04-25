import { useState, useEffect } from "react";

const OPENAI_KEY = "YOUR_OPENAI_API_KEY_HERE";
const YAHOO_PROXY = "https://query1.finance.yahoo.com/v8/finance/chart";

async function fetchYahooData(symbol, days = 90, customInterval = null, customRange = null) {
  const interval = customInterval || (days <= 0.5 ? "15m" : days <= 1 ? "1d" : days <= 7 ? "1d" : days <= 90 ? "1d" : days <= 365 ? "1wk" : "1mo");
  const range = customRange || (days <= 7 ? "5d" : days <= 30 ? "1mo" : days <= 90 ? "3mo" : days <= 365 ? "1y" : "5y");
  const url = `${YAHOO_PROXY}/${symbol}?interval=${interval}&range=${range}`;
  const res = await fetch(url, { headers: { "Accept": "application/json", "User-Agent": "Mozilla/5.0" } });
  const json = await res.json();
  const result = json?.chart?.result?.[0];
  if (!result) throw new Error("No data for " + symbol);
  const timestamps = result.timestamp || [];
  const q = result.indicators?.quote?.[0] || {};
  const opens = q.open || [], highs = q.high || [], lows = q.low || [], closes = q.close || [], volumes = q.volume || [];
  return timestamps.map((t, i) => ({ t: t * 1000, o: opens[i] ? parseFloat(opens[i].toFixed(2)) : null, h: highs[i] ? parseFloat(highs[i].toFixed(2)) : null, l: lows[i] ? parseFloat(lows[i].toFixed(2)) : null, c: closes[i] ? parseFloat(closes[i].toFixed(2)) : null, v: volumes[i] || 0 })).filter(b => b.c !== null && b.c > 0);
}

const WATCHLIST = [
  { symbol: "TSLA", name: "Tesla" }, { symbol: "AAPL", name: "Apple" }, { symbol: "NVDA", name: "NVIDIA" },
  { symbol: "AMZN", name: "Amazon" }, { symbol: "MSFT", name: "Microsoft" }, { symbol: "SPY", name: "S&P 500 ETF" },
  { symbol: "META", name: "Meta" }, { symbol: "GOOGL", name: "Alphabet" }, { symbol: "AMD", name: "AMD" },
  { symbol: "NFLX", name: "Netflix" }, { symbol: "DIS", name: "Disney" }, { symbol: "JPM", name: "JPMorgan" },
];
const HIDDEN_GEMS = [{ symbol: "MRLN", name: "Merlin AI Flight", gem: true, thesis: "AI autonomous flight OS. 800+ military aircraft under contract. $1.6B ARR potential. Strong Buy — $25 target." }];
const TIMEFRAMES = [
  { label: "1m", days: 0.04, interval: "1m", range: "1d" }, { label: "5m", days: 0.2, interval: "5m", range: "5d" },
  { label: "15m", days: 0.5, interval: "15m", range: "5d" }, { label: "1D", days: 1, interval: "1d", range: "5d" },
  { label: "1W", days: 7, interval: "1d", range: "1mo" }, { label: "1M", days: 30, interval: "1d", range: "1mo" },
  { label: "3M", days: 90, interval: "1d", range: "3mo" }, { label: "1Y", days: 365, interval: "1wk", range: "1y" },
  { label: "5Y", days: 1825, interval: "1mo", range: "5y" },
];

function formatNum(n, dec = 2) { if (n === null || n === undefined) return "—"; return Number(n).toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec }); }
function calcRSI(closes, period = 14) { if (closes.length < period + 1) return []; let gains = [], losses = []; for (let i = 1; i < closes.length; i++) { const diff = closes[i] - closes[i-1]; gains.push(diff > 0 ? diff : 0); losses.push(diff < 0 ? Math.abs(diff) : 0); } let avgGain = gains.slice(0, period).reduce((a,b)=>a+b,0)/period; let avgLoss = losses.slice(0, period).reduce((a,b)=>a+b,0)/period; const rsiArr = []; for (let i = period; i < gains.length; i++) { avgGain = (avgGain*(period-1)+gains[i])/period; avgLoss = (avgLoss*(period-1)+losses[i])/period; const rs = avgLoss===0?100:avgGain/avgLoss; rsiArr.push(Math.round((100-100/(1+rs))*100)/100); } return rsiArr; }
function calcEMA(arr, period) { if (!arr||arr.length===0) return []; const k=2/(period+1); const ema=[arr[0]]; for(let i=1;i<arr.length;i++) ema.push(arr[i]*k+ema[i-1]*(1-k)); return ema; }
function calcMACD(closes) { if(closes.length<26) return {macd:[],signal:[],histogram:[]}; const ema12=calcEMA(closes,12); const ema26=calcEMA(closes,26); const macd=ema12.map((v,i)=>v-ema26[i]); const signal=calcEMA(macd.slice(25),9); const histogram=signal.map((s,i)=>macd[25+i]-s); return {macd:macd.slice(25),signal,histogram}; }
function calcBollinger(closes,period=20,multiplier=2) { const upper=[],middle=[],lower=[]; for(let i=period-1;i<closes.length;i++){const slice=closes.slice(i-period+1,i+1);const mean=slice.reduce((a,b)=>a+b,0)/period;const std=Math.sqrt(slice.reduce((a,b)=>a+Math.pow(b-mean,2),0)/period);middle.push(mean);upper.push(mean+multiplier*std);lower.push(mean-multiplier*std);} return {upper,middle,lower}; }
function calcStochastic(data,kPeriod=14) { if(!data||data.length<kPeriod) return {k:[],d:[]}; const kArr=[]; for(let i=kPeriod-1;i<data.length;i++){const slice=data.slice(i-kPeriod+1,i+1);const highVal=Math.max(...slice.map(d=>d.h||d.c));const lowVal=Math.min(...slice.map(d=>d.l||d.c));const r=highVal-lowVal;kArr.push(r===0?50:((data[i].c-lowVal)/r)*100);} const kSmooth=[]; for(let i=2;i<kArr.length;i++) kSmooth.push((kArr[i]+kArr[i-1]+kArr[i-2])/3); const dArr=[]; for(let i=2;i<kSmooth.length;i++) dArr.push((kSmooth[i]+kSmooth[i-1]+kSmooth[i-2])/3); return {k:kSmooth.slice(2),d:dArr}; }

function getSignal(data) {
  if (!data||data.length<5) return {signal:"LOADING",color:"#888",score:0,confidence:0,reasons:[]};
  const closes=data.map(d=>d.c); const last=closes[closes.length-1]; const prev=closes[closes.length-2];
  const ma5=closes.slice(-5).reduce((a,b)=>a+b,0)/5; const ma10=closes.length>=10?closes.slice(-10).reduce((a,b)=>a+b,0)/10:ma5;
  const change=((last-prev)/prev)*100; const volume=data[data.length-1].v; const avgVol=data.slice(-5).reduce((a,b)=>a+b.v,0)/5; const volRatio=volume/avgVol;
  const rsi=calcRSI(closes); const lastRSI=rsi.length>0?rsi[rsi.length-1]:50;
  let score=0,reasons=[];
  if(last>ma5){score+=1;reasons.push("Price above 5-day MA ✓");}else{score-=1;reasons.push("Price below 5-day MA ✗");}
  if(ma5>ma10){score+=1;reasons.push("5-day MA above 10-day MA ✓");}else{score-=1;reasons.push("5-day MA below 10-day MA ✗");}
  if(change>0){score+=1;reasons.push(`Positive day change +${formatNum(change)}% ✓`);}else{score-=1;reasons.push(`Negative day change ${formatNum(change)}% ✗`);}
  if(volRatio>1.1){score+=1;reasons.push("Above average volume ✓");}else reasons.push("Normal/low volume");
  if(lastRSI<30){score+=1;reasons.push(`RSI oversold (${lastRSI}) — possible bounce ✓`);}
  else if(lastRSI>70){score-=1;reasons.push(`RSI overbought (${lastRSI}) — caution ✗`);}
  else reasons.push(`RSI neutral (${lastRSI})`);
  let signal,color;
  if(score>=4){signal="STRONG BUY";color="#00c853";}else if(score===3){signal="BUY";color="#69f0ae";}else if(score===2){signal="WEAK BUY";color="#b9f6ca";}else if(score===0||score===1){signal="NEUTRAL";color="#ffd740";}else if(score===-1){signal="WEAK SELL";color="#ffab40";}else if(score===-2){signal="SELL";color="#ff6d00";}else{signal="STRONG SELL";color="#d50000";}
  return {signal,color,score,confidence:Math.round(((score+5)/10)*100),reasons,ma5,ma10,change,rsi:lastRSI};
}

function CandlestickChart({data,height=280,showBollinger}){
  if(!data||data.length<2) return <div style={{color:"#555",textAlign:"center",padding:40}}>Loading chart...</div>;
  const W=700,H=height,PAD={top:20,bottom:30,left:60,right:20};
  const chartW=W-PAD.left-PAD.right,chartH=H-PAD.top-PAD.bottom;
  const display=data.slice(-80),closes=display.map(d=>d.c);
  let bollUpper=[],bollMiddle=[],bollLower=[];
  if(showBollinger&&display.length>=20){const b=calcBollinger(closes);bollUpper=b.upper;bollMiddle=b.middle;bollLower=b.lower;}
  const bollOffset=display.length-bollUpper.length;
  const allPrices=display.flatMap(d=>[d.h,d.l]);
  if(showBollinger&&bollUpper.length>0) allPrices.push(...bollUpper,...bollLower);
  const minP=Math.min(...allPrices),maxP=Math.max(...allPrices),priceRange=maxP-minP||1;
  const barW=(chartW/display.length)*0.6;
  const xPos=(i)=>PAD.left+(i+0.5)*(chartW/display.length);
  const yPos=(p)=>PAD.top+chartH-((p-minP)/priceRange)*chartH;
  const ma5pts=closes.map((_,i)=>{if(i<4)return null;const avg=closes.slice(i-4,i+1).reduce((a,b)=>a+b,0)/5;return `${xPos(i)},${yPos(avg)}`;}).filter(Boolean).join(" ");
  const ma10pts=closes.map((_,i)=>{if(i<9)return null;const avg=closes.slice(i-9,i+1).reduce((a,b)=>a+b,0)/10;return `${xPos(i)},${yPos(avg)}`;}).filter(Boolean).join(" ");
  const bollUpperPts=bollUpper.map((v,i)=>`${xPos(bollOffset+i)},${yPos(v)}`).join(" ");
  const bollLowerPts=bollLower.map((v,i)=>`${xPos(bollOffset+i)},${yPos(v)}`).join(" ");
  const bollMiddlePts=bollMiddle.map((v,i)=>`${xPos(bollOffset+i)},${yPos(v)}`).join(" ");
  const bollFillPts=[...bollUpper.map((v,i)=>`${xPos(bollOffset+i)},${yPos(v)}`),...bollLower.map((v,i)=>`${xPos(bollOffset+bollLower.length-1-i)},${yPos(v)}`)].join(" ");
  const priceLabels=[];
  for(let i=0;i<=4;i++) priceLabels.push({price:minP+(priceRange*i)/4,y:yPos(minP+(priceRange*i)/4)});
  return (
    <div style={{overflowX:"auto"}}>
      <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{display:"block",minWidth:320}}>
        {priceLabels.map((pl,i)=>(<g key={i}><line x1={PAD.left} y1={pl.y} x2={W-PAD.right} y2={pl.y} stroke="#1e2d4a" strokeWidth="1" strokeDasharray="4,4"/><text x={PAD.left-6} y={pl.y+4} fill="#8899bb" fontSize="10" textAnchor="end">${formatNum(pl.price,0)}</text></g>))}
        <line x1={PAD.left} y1={yPos(maxP)} x2={W-PAD.right} y2={yPos(maxP)} stroke="#ff4444" strokeWidth="1.5" strokeDasharray="6,4" opacity="0.9"/>
        <text x={PAD.left+4} y={yPos(maxP)-4} fill="#ff4444" fontSize="9">⬆ Resistance ${formatNum(maxP)}</text>
        <line x1={PAD.left} y1={yPos(minP)} x2={W-PAD.right} y2={yPos(minP)} stroke="#00c853" strokeWidth="1.5" strokeDasharray="6,4" opacity="0.9"/>
        <text x={PAD.left+4} y={yPos(minP)+12} fill="#00c853" fontSize="9">⬇ Support ${formatNum(minP)}</text>
        {showBollinger&&bollFillPts&&<polygon points={bollFillPts} fill="#4fc3f711"/>}
        {showBollinger&&bollUpperPts&&<polyline points={bollUpperPts} fill="none" stroke="#4fc3f7" strokeWidth="1" strokeDasharray="3,3" opacity="0.7"/>}
        {showBollinger&&bollLowerPts&&<polyline points={bollLowerPts} fill="none" stroke="#4fc3f7" strokeWidth="1" strokeDasharray="3,3" opacity="0.7"/>}
        {showBollinger&&bollMiddlePts&&<polyline points={bollMiddlePts} fill="none" stroke="#4fc3f766" strokeWidth="1"/>}
        {ma5pts&&<polyline points={ma5pts} fill="none" stroke="#ffd740" strokeWidth="1.5" opacity="0.8"/>}
        {ma10pts&&<polyline points={ma10pts} fill="none" stroke="#7c4dff" strokeWidth="1.5" opacity="0.8"/>}
        {display.map((d,i)=>{const isUp=d.c>=d.o;const color=isUp?"#00c853":"#d50000";const candleX=xPos(i);const bodyTop=yPos(Math.max(d.o,d.c));const bodyH=Math.max(2,Math.abs(yPos(d.o)-yPos(d.c)));return(<g key={i}><line x1={candleX} y1={yPos(d.h)} x2={candleX} y2={yPos(d.l)} stroke={color} strokeWidth="1.5"/><rect x={candleX-barW/2} y={bodyTop} width={barW} height={bodyH} fill={color} rx="1"/></g>);})}
        {display.map((d,i)=>{if(i%Math.max(1,Math.floor(display.length/8))!==0)return null;const date=new Date(d.t).toLocaleDateString("en-US",{month:"short",day:"numeric"});return <text key={i} x={xPos(i)} y={H-6} fill="#8899bb" fontSize="9" textAnchor="middle">{date}</text>;})}
      </svg>
    </div>
  );
}

function VolumeChart({data,height=70}){
  if(!data||data.length<2) return null;
  const display=data.slice(-80),W=700,H=height,PAD={top:8,bottom:20,left:60,right:20};
  const chartW=W-PAD.left-PAD.right,chartH=H-PAD.top-PAD.bottom;
  const maxV=Math.max(...display.map(d=>d.v));
  const barW=(chartW/display.length)*0.7;
  const xPos=(i)=>PAD.left+(i+0.5)*(chartW/display.length);
  const yPos=(v)=>PAD.top+chartH-(v/maxV)*chartH;
  return(<div><div style={{color:"#8899bb",fontSize:11,fontWeight:700,marginBottom:4}}>📦 VOLUME</div><svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{display:"block",minWidth:320}}>{display.map((d,i)=>(<rect key={i} x={xPos(i)-barW/2} y={yPos(d.v)} width={barW} height={Math.max(1,chartH-(yPos(d.v)-PAD.top))} fill={d.c>=d.o?"#00c85355":"#d5000055"}/>))}<text x={PAD.left-6} y={PAD.top+8} fill="#8899bb" fontSize="9" textAnchor="end">{(maxV/1e6).toFixed(0)}M</text></svg></div>);
}

function RSIChart({data,height=110}){
  if(!data||data.length<15) return null;
  const closes=data.map(d=>d.c);const rsiArr=calcRSI(closes.slice(-80));if(rsiArr.length<2) return null;
  const W=700,H=height,PAD={top:10,bottom:20,left:60,right:20};
  const chartW=W-PAD.left-PAD.right,chartH=H-PAD.top-PAD.bottom;
  const xPos=(i)=>PAD.left+(i/(rsiArr.length-1))*chartW;
  const yPos=(v)=>PAD.top+chartH-(v/100)*chartH;
  const pts=rsiArr.map((v,i)=>`${xPos(i)},${yPos(v)}`).join(" ");
  const lastRSI=rsiArr[rsiArr.length-1];
  const rsiColor=lastRSI>70?"#d50000":lastRSI<30?"#00c853":"#4fc3f7";
  return(<div><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:4}}><span style={{color:"#8899bb",fontSize:11,fontWeight:700}}>📊 RSI (14)</span><span style={{color:rsiColor,fontSize:12,fontWeight:800}}>{lastRSI} {lastRSI>70?"⚠️ Overbought":lastRSI<30?"✅ Oversold":"— Neutral"}</span></div><svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{display:"block",minWidth:320}}><rect x={PAD.left} y={yPos(70)} width={chartW} height={yPos(100)-yPos(70)} fill="#d5000011"/><rect x={PAD.left} y={PAD.top} width={chartW} height={yPos(30)-PAD.top} fill="#00c85311"/><line x1={PAD.left} y1={yPos(70)} x2={W-PAD.right} y2={yPos(70)} stroke="#d5000055" strokeWidth="1" strokeDasharray="4,3"/><line x1={PAD.left} y1={yPos(30)} x2={W-PAD.right} y2={yPos(30)} stroke="#00c85355" strokeWidth="1" strokeDasharray="4,3"/><line x1={PAD.left} y1={yPos(50)} x2={W-PAD.right} y2={yPos(50)} stroke="#ffffff22" strokeWidth="1"/><text x={PAD.left-6} y={yPos(70)+4} fill="#d50000" fontSize="9" textAnchor="end">70</text><text x={PAD.left-6} y={yPos(50)+4} fill="#888" fontSize="9" textAnchor="end">50</text><text x={PAD.left-6} y={yPos(30)+4} fill="#00c853" fontSize="9" textAnchor="end">30</text><polyline points={pts} fill="none" stroke={rsiColor} strokeWidth="2"/><circle cx={xPos(rsiArr.length-1)} cy={yPos(lastRSI)} r="3" fill={rsiColor}/></svg></div>);
}

function MACDChart({data,height=110}){
  if(!data||data.length<30) return null;
  const closes=data.map(d=>d.c);const {macd,signal,histogram}=calcMACD(closes.slice(-80));if(!macd||macd.length<2) return null;
  const W=700,H=height,PAD={top:10,bottom:20,left:60,right:20};
  const chartW=W-PAD.left-PAD.right,chartH=H-PAD.top-PAD.bottom;
  const allVals=[...macd,...signal,...histogram];const minV=Math.min(...allVals),maxV=Math.max(...allVals),range=maxV-minV||1;
  const xPos=(i)=>PAD.left+(i/(macd.length-1))*chartW;
  const yPos=(v)=>PAD.top+chartH-((v-minV)/range)*chartH;
  const macdPts=macd.map((v,i)=>`${xPos(i)},${yPos(v)}`).join(" ");
  const sigPts=signal.map((v,i)=>`${xPos(i)},${yPos(v)}`).join(" ");
  const barW=(chartW/histogram.length)*0.6;
  const lastMACD=macd[macd.length-1],lastSignal=signal[signal.length-1];
  return(<div><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:4}}><span style={{color:"#8899bb",fontSize:11,fontWeight:700}}>⚡ MACD (12,26,9)</span><span style={{color:lastMACD>lastSignal?"#00c853":"#d50000",fontSize:12,fontWeight:800}}>{lastMACD>lastSignal?"📈 Bullish":"📉 Bearish"}</span></div><svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{display:"block",minWidth:320}}><line x1={PAD.left} y1={yPos(0)} x2={W-PAD.right} y2={yPos(0)} stroke="#ffffff22" strokeWidth="1"/>{histogram.map((v,i)=>(<rect key={i} x={PAD.left+(i/(histogram.length-1))*chartW-barW/2} y={v>=0?yPos(v):yPos(0)} width={barW} height={Math.abs(yPos(v)-yPos(0))} fill={v>=0?"#00c85366":"#d5000066"}/>))}<polyline points={macdPts} fill="none" stroke="#4fc3f7" strokeWidth="2"/><polyline points={sigPts} fill="none" stroke="#ff6d00" strokeWidth="1.5" strokeDasharray="4,3"/></svg></div>);
}

function StochasticChart({data,height=110}){
  if(!data||data.length<20) return null;
  const {k,d}=calcStochastic(data.slice(-80));if(!k||k.length<2) return null;
  const W=700,H=height,PAD={top:10,bottom:20,left:60,right:20};
  const chartW=W-PAD.left-PAD.right,chartH=H-PAD.top-PAD.bottom;
  const xPos=(i,len)=>PAD.left+(i/(len-1))*chartW;
  const yPos=(v)=>PAD.top+chartH-(v/100)*chartH;
  const kPts=k.map((v,i)=>`${xPos(i,k.length)},${yPos(v)}`).join(" ");
  const dPts=d.map((v,i)=>`${xPos(i+(k.length-d.length),k.length)},${yPos(v)}`).join(" ");
  const lastK=k[k.length-1],lastD=d[d.length-1];
  const stochColor=lastK>80?"#d50000":lastK<20?"#00c853":"#ffd740";
  return(<div><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:4}}><span style={{color:"#8899bb",fontSize:11,fontWeight:700}}>🌀 Stochastic (14,3,3)</span><span style={{fontSize:12,fontWeight:800}}><span style={{color:stochColor}}>%K: {lastK.toFixed(1)}</span><span style={{color:"#ff6d00",marginLeft:10}}>%D: {lastD?lastD.toFixed(1):"—"}</span></span></div><svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{display:"block",minWidth:320}}><rect x={PAD.left} y={yPos(80)} width={chartW} height={yPos(100)-yPos(80)} fill="#d5000011"/><rect x={PAD.left} y={PAD.top} width={chartW} height={yPos(20)-PAD.top} fill="#00c85311"/><line x1={PAD.left} y1={yPos(80)} x2={W-PAD.right} y2={yPos(80)} stroke="#d5000055" strokeWidth="1" strokeDasharray="4,3"/><line x1={PAD.left} y1={yPos(20)} x2={W-PAD.right} y2={yPos(20)} stroke="#00c85355" strokeWidth="1" strokeDasharray="4,3"/><polyline points={kPts} fill="none" stroke={stochColor} strokeWidth="2"/>{dPts&&<polyline points={dPts} fill="none" stroke="#ff6d00" strokeWidth="1.5" strokeDasharray="4,3"/>}</svg></div>);
}

function PriceHistoryTable({data}){
  if(!data||data.length===0) return null;
  const display=[...data].reverse();
  return(<div style={{marginTop:16}}><div style={{color:"#ffd740",fontSize:13,fontWeight:800,marginBottom:8}}>📋 Full Price History</div><div style={{overflowX:"auto",maxHeight:320,overflowY:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",fontSize:11,color:"#ccd6f6"}}><thead style={{position:"sticky",top:0,background:"#0a1628"}}><tr>{["Date","Open","High","Low","Close","Volume","% Chg"].map(h=>(<th key={h} style={{padding:"6px 8px",textAlign:"right",color:"#ffd740",fontWeight:700,borderBottom:"1px solid #1e2d4a"}}>{h}</th>))}</tr></thead><tbody>{display.map((d,i)=>{const prev=display[i+1];const pctChg=prev?((d.c-prev.c)/prev.c*100):0;const isUp=pctChg>=0;return(<tr key={i} style={{borderBottom:"1px solid #0d1f3c",background:i%2===0?"#0a1628":"#0d1f3c"}}><td style={{padding:"5px 8px",textAlign:"right",color:"#8899bb"}}>{new Date(d.t).toLocaleDateString()}</td><td style={{padding:"5px 8px",textAlign:"right"}}>${formatNum(d.o)}</td><td style={{padding:"5px 8px",textAlign:"right",color:"#00c853"}}>${formatNum(d.h)}</td><td style={{padding:"5px 8px",textAlign:"right",color:"#d50000"}}>${formatNum(d.l)}</td><td style={{padding:"5px 8px",textAlign:"right",fontWeight:700}}>${formatNum(d.c)}</td><td style={{padding:"5px 8px",textAlign:"right",color:"#8899bb"}}>{(d.v/1e6).toFixed(2)}M</td><td style={{padding:"5px 8px",textAlign:"right",color:isUp?"#00c853":"#d50000",fontWeight:700}}>{prev?`${isUp?"+":""}${formatNum(pctChg)}%`:"—"}</td></tr>);})}</tbody></table></div></div>);
}

export default function Home() {
  const [selected, setSelected] = useState(WATCHLIST[0]);
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [timeframe, setTimeframe] = useState(TIMEFRAMES[6]);
  const [showBollinger, setShowBollinger] = useState(false);
  const [watchlistData, setWatchlistData] = useState({});
  const [activeTab, setActiveTab] = useState("chart");
  const [aiAnalysis, setAiAnalysis] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [budget, setBudget] = useState(1000);
  const [guideResult, setGuideResult] = useState("");
  const [guideLoading, setGuideLoading] = useState(false);
  const [optionsResult, setOptionsResult] = useState("");
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [tickerTape, setTickerTape] = useState([]);
  const [gemSelected, setGemSelected] = useState(null);

  useEffect(() => { loadWatchlistData(); loadTickerTape(); }, []);
  useEffect(() => { if (selected) loadChartData(selected.symbol); }, [selected, timeframe]);

  async function loadWatchlistData() {
    const results = {};
    for (const stock of WATCHLIST) {
      try {
        const data = await fetchYahooData(stock.symbol, 5, "1d", "5d");
        if (data && data.length >= 2) { const last = data[data.length-1]; const prev = data[data.length-2]; results[stock.symbol] = { price: last.c, change: ((last.c-prev.c)/prev.c*100).toFixed(2) }; }
      } catch(e) { results[stock.symbol] = { price: null, change: null }; }
      await new Promise(r => setTimeout(r, 300));
    }
    setWatchlistData(results);
  }

  async function loadTickerTape() {
    const symbols = ["TSLA","AAPL","NVDA","AMZN","MSFT","META","GOOGL","AMD","NFLX","SPY"];
    const tape = [];
    for (const sym of symbols) {
      try {
        const data = await fetchYahooData(sym, 5, "1d", "5d");
        if (data && data.length >= 2) { const last = data[data.length-1]; const prev = data[data.length-2]; tape.push({ symbol: sym, price: last.c, change: ((last.c-prev.c)/prev.c*100).toFixed(2) }); }
      } catch(e) {}
      await new Promise(r => setTimeout(r, 200));
    }
    setTickerTape(tape);
  }

  async function loadChartData(symbol) {
    setLoading(true);
    try { const data = await fetchYahooData(symbol, timeframe.days, timeframe.interval, timeframe.range); setChartData(data); }
    catch(e) { setChartData([]); }
    setLoading(false);
  }

  async function runAIAnalysis() {
    if (!chartData||chartData.length<5) return;
    setAiLoading(true); setAiAnalysis("");
    const sig = getSignal(chartData); const last = chartData[chartData.length-1];
    const prompt = `You are a professional financial analyst. Analyze ${selected?.name} (${selected?.symbol}): Current Price: $${last.c}, Signal: ${sig.signal} (Confidence: ${sig.confidence}%), RSI: ${sig.rsi}, Day Change: ${sig.change?.toFixed(2)}%. Provide a concise 3-paragraph analysis: 1) Current trend, 2) Key risks, 3) Recommendation.`;
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", { method:"POST", headers:{"Content-Type":"application/json","Authorization":`Bearer ${OPENAI_KEY}`}, body: JSON.stringify({model:"gpt-4o",messages:[{role:"user",content:prompt}],max_tokens:400}) });
      const json = await res.json(); setAiAnalysis(json.choices?.[0]?.message?.content || "Analysis unavailable.");
    } catch(e) { setAiAnalysis("AI analysis failed. Please try again."); }
    setAiLoading(false);
  }

  async function runGuide() {
    if (!chartData||chartData.length<5) return;
    setGuideLoading(true); setGuideResult("");
    const sig = getSignal(chartData); const last = chartData[chartData.length-1];
    const prompt = `You are a financial advisor. A beginner investor has $${budget} to invest. Stock: ${selected?.name} (${selected?.symbol}) at $${last.c}. Signal: ${sig.signal}, RSI: ${sig.rsi}, Confidence: ${sig.confidence}%. Give a specific plan: shares, entry price, stop-loss, take-profit. 3-4 sentences max.`;
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", { method:"POST", headers:{"Content-Type":"application/json","Authorization":`Bearer ${OPENAI_KEY}`}, body: JSON.stringify({model:"gpt-4o",messages:[{role:"user",content:prompt}],max_tokens:300}) });
      const json = await res.json(); setGuideResult(json.choices?.[0]?.message?.content || "Guide unavailable.");
    } catch(e) { setGuideResult("Guide failed. Please try again."); }
    setGuideLoading(false);
  }

  async function runOptions() {
    if (!chartData||chartData.length<5) return;
    setOptionsLoading(true); setOptionsResult("");
    const sig = getSignal(chartData); const last = chartData[chartData.length-1];
    const prompt = `You are an options expert. Analyze ${selected?.name} (${selected?.symbol}) at $${last.c}. Signal: ${sig.signal}, RSI: ${sig.rsi}. Recommend: 1) Call or Put, 2) Strike price, 3) Expiration, 4) Premium estimate, 5) Max risk. 4-5 sentences.`;
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", { method:"POST", headers:{"Content-Type":"application/json","Authorization":`Bearer ${OPENAI_KEY}`}, body: JSON.stringify({model:"gpt-4o",messages:[{role:"user",content:prompt}],max_tokens:300}) });
      const json = await res.json(); setOptionsResult(json.choices?.[0]?.message?.content || "Options unavailable.");
    } catch(e) { setOptionsResult("Options analysis failed. Please try again."); }
    setOptionsLoading(false);
  }

  const current = gemSelected || selected;
  const sig = getSignal(chartData);
  const last = chartData[chartData.length-1];

  return (
    <div style={{minHeight:"100vh",background:"linear-gradient(135deg,#020b18 0%,#0a1628 50%,#020b18 100%)",color:"#ccd6f6",fontFamily:"'Segoe UI',sans-serif"}}>
      {tickerTape.length>0&&(<div style={{background:"#0d1f3c",borderBottom:"1px solid #1e2d4a",overflow:"hidden",padding:"8px 0"}}><div style={{display:"flex",gap:32,animation:"ticker 30s linear infinite",whiteSpace:"nowrap"}}>{[...tickerTape,...tickerTape].map((t,i)=>(<span key={i} style={{fontSize:12,fontWeight:700}}><span style={{color:"#ffd740"}}>{t.symbol}</span><span style={{color:"#ccd6f6",marginLeft:6}}>${t.price}</span><span style={{color:parseFloat(t.change)>=0?"#00c853":"#d50000",marginLeft:6}}>{parseFloat(t.change)>=0?"▲":"▼"}{Math.abs(t.change)}%</span></span>))}</div></div>)}
      <style>{`@keyframes ticker{from{transform:translateX(0)}to{transform:translateX(-50%)}}`}</style>
      <div style={{maxWidth:1200,margin:"0 auto",padding:"20px 16px"}}>
        <div style={{textAlign:"center",marginBottom:24}}>
          <div style={{fontSize:28,fontWeight:900,background:"linear-gradient(90deg,#ffd740,#00c853)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>👑 MarketPulse AI</div>
          <div style={{color:"#8899bb",fontSize:13,marginTop:4}}>Professional Market Intelligence Platform</div>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"240px 1fr",gap:16}}>
          <div>
            <div style={{background:"#0d1f3c",borderRadius:12,padding:12,marginBottom:12}}>
              <div style={{color:"#ffd740",fontSize:11,fontWeight:800,marginBottom:8}}>📊 WATCHLIST</div>
              {WATCHLIST.map(stock=>{const d=watchlistData[stock.symbol];const isUp=d&&parseFloat(d.change)>=0;return(<div key={stock.symbol} onClick={()=>{setSelected(stock);setGemSelected(null);}} style={{padding:"8px 10px",borderRadius:8,marginBottom:4,cursor:"pointer",background:selected?.symbol===stock.symbol&&!gemSelected?"#1e2d4a":"transparent",borderLeft:selected?.symbol===stock.symbol&&!gemSelected?"3px solid #ffd740":"3px solid transparent"}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><div><div style={{fontWeight:700,fontSize:13,color:"#fff"}}>{stock.symbol}</div><div style={{fontSize:10,color:"#8899bb"}}>{stock.name}</div></div><div style={{textAlign:"right"}}><div style={{fontSize:12,fontWeight:700}}>{d?.price?`$${d.price}`:"..."}</div><div style={{fontSize:10,color:isUp?"#00c853":"#d50000"}}>{d?.change?`${isUp?"▲":"▼"}${Math.abs(d.change)}%`:""}</div></div></div></div>);})}
            </div>
            <div style={{background:"linear-gradient(135deg,#1a0533,#2d1052)",borderRadius:12,padding:12,border:"1px solid #7c4dff44"}}>
              <div style={{color:"#ffd740",fontSize:11,fontWeight:800,marginBottom:4}}>💎 HIDDEN GEMS</div>
              <div style={{color:"#9c6dff",fontSize:9,marginBottom:8}}>⚠️ High Risk / High Reward</div>
              {HIDDEN_GEMS.map(gem=>(<div key={gem.symbol} onClick={()=>{setGemSelected(gem);setSelected(null);loadChartData(gem.symbol);}} style={{padding:"8px 10px",borderRadius:8,cursor:"pointer",background:gemSelected?.symbol===gem.symbol?"#2d1052":"transparent",border:"1px solid #7c4dff33",marginBottom:4}}><div style={{fontWeight:700,fontSize:13,color:"#ffd740"}}>{gem.symbol}</div><div style={{fontSize:10,color:"#c4a0ff"}}>{gem.name}</div></div>))}
            </div>
          </div>
          <div>
            {current&&(
              <div>
                <div style={{background:"#0d1f3c",borderRadius:12,padding:16,marginBottom:12}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:12}}>
                    <div><div style={{fontSize:22,fontWeight:900,color:"#fff"}}>{current.symbol}</div><div style={{color:"#8899bb",fontSize:13}}>{current.name}</div></div>
                    <div style={{textAlign:"right"}}><div style={{fontSize:24,fontWeight:900,color:"#ffd740"}}>{last?`$${last.c}`:"Loading..."}</div><div style={{fontSize:14,fontWeight:700,color:sig.color,background:sig.color+"22",padding:"4px 10px",borderRadius:20}}>{sig.signal}</div></div>
                  </div>
                  {gemSelected&&<div style={{background:"#2d105244",border:"1px solid #7c4dff44",borderRadius:8,padding:10,marginBottom:12,fontSize:12,color:"#c4a0ff"}}>💡 {gemSelected.thesis}</div>}
                  <div style={{display:"flex",gap:8,marginBottom:12,flexWrap:"wrap"}}>
                    {TIMEFRAMES.map(tf=>(<button key={tf.label} onClick={()=>setTimeframe(tf)} style={{padding:"4px 10px",borderRadius:6,border:"none",cursor:"pointer",fontWeight:700,fontSize:11,background:timeframe.label===tf.label?"#ffd740":"#1e2d4a",color:timeframe.label===tf.label?"#000":"#8899bb"}}>{tf.label}</button>))}
                    <button onClick={()=>setShowBollinger(!showBollinger)} style={{padding:"4px 10px",borderRadius:6,border:"none",cursor:"pointer",fontWeight:700,fontSize:11,background:showBollinger?"#4fc3f7":"#1e2d4a",color:showBollinger?"#000":"#8899bb"}}>BB</button>
                  </div>
                  {loading?<div style={{textAlign:"center",padding:40,color:"#ffd740"}}>⏳ Loading chart...</div>:<CandlestickChart data={chartData} showBollinger={showBollinger}/>}
                  <VolumeChart data={chartData}/>
                  <div style={{marginTop:16,borderTop:"1px solid #1e2d4a",paddingTop:16}}>
                    <div style={{color:"#ffd740",fontSize:12,fontWeight:800,marginBottom:12}}>📈 OSCILLATOR PANEL</div>
                    <RSIChart data={chartData}/>
                    <div style={{marginTop:12}}><MACDChart data={chartData}/></div>
                    <div style={{marginTop:12}}><StochasticChart data={chartData}/></div>
                  </div>
                  <PriceHistoryTable data={chartData}/>
                </div>
                <div style={{display:"flex",gap:8,marginBottom:12}}>
                  {["chart","ai","guide","options"].map(tab=>(<button key={tab} onClick={()=>setActiveTab(tab)} style={{flex:1,padding:"10px",borderRadius:8,border:"none",cursor:"pointer",fontWeight:700,fontSize:12,background:activeTab===tab?"#ffd740":"#0d1f3c",color:activeTab===tab?"#000":"#8899bb"}}>{tab==="chart"?"📊 Signals":tab==="ai"?"🤖 AI Analysis":tab==="guide"?"📘 Guide":"⚡ Options"}</button>))}
                </div>
                {activeTab==="chart"&&(<div style={{background:"#0d1f3c",borderRadius:12,padding:16}}><div style={{color:"#ffd740",fontSize:13,fontWeight:800,marginBottom:12}}>🎯 Trade Signal Analysis</div><div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10,marginBottom:12}}><div style={{background:"#1e2d4a",borderRadius:8,padding:10,textAlign:"center"}}><div style={{color:"#8899bb",fontSize:10}}>CONFIDENCE</div><div style={{color:"#ffd740",fontSize:20,fontWeight:900}}>{sig.confidence}%</div></div><div style={{background:"#1e2d4a",borderRadius:8,padding:10,textAlign:"center"}}><div style={{color:"#8899bb",fontSize:10}}>RSI</div><div style={{color:sig.rsi>70?"#d50000":sig.rsi<30?"#00c853":"#ffd740",fontSize:20,fontWeight:900}}>{sig.rsi}</div></div><div style={{background:"#1e2d4a",borderRadius:8,padding:10,textAlign:"center"}}><div style={{color:"#8899bb",fontSize:10}}>DAY CHG</div><div style={{color:sig.change>=0?"#00c853":"#d50000",fontSize:20,fontWeight:900}}>{sig.change?`${sig.change>=0?"+":""}${formatNum(sig.change)}%`:"—"}</div></div></div>{sig.reasons?.map((r,i)=>(<div key={i} style={{padding:"6px 10px",borderRadius:6,marginBottom:4,background:r.includes("✓")?"#00c85311":r.includes("✗")?"#d5000011":"#1e2d4a",color:r.includes("✓")?"#00c853":r.includes("✗")?"#ff4444":"#8899bb",fontSize:12}}>{r}</div>))}</div>)}
                {activeTab==="ai"&&(<div style={{background:"#0d1f3c",borderRadius:12,padding:16}}><div style={{color:"#ffd740",fontSize:13,fontWeight:800,marginBottom:12}}>🤖 AI Market Analysis</div><button onClick={runAIAnalysis} disabled={aiLoading} style={{width:"100%",padding:12,background:"linear-gradient(90deg,#ffd740,#ff6d00)",border:"none",borderRadius:8,fontWeight:800,fontSize:14,cursor:"pointer",marginBottom:12,color:"#000"}}>{aiLoading?"⏳ Analyzing...":"🚀 Run AI Analysis"}</button>{aiAnalysis&&<div style={{background:"#1e2d4a",borderRadius:8,padding:14,fontSize:13,lineHeight:1.6,color:"#ccd6f6",whiteSpace:"pre-wrap"}}>{aiAnalysis}</div>}</div>)}
                {activeTab==="guide"&&(<div style={{background:"#0d1f3c",borderRadius:12,padding:16}}><div style={{color:"#ffd740",fontSize:13,fontWeight:800,marginBottom:12}}>📘 Smart Investment Guide</div><div style={{marginBottom:12}}><div style={{color:"#8899bb",fontSize:11,marginBottom:6}}>Your Budget:</div><div style={{display:"flex",gap:8,flexWrap:"wrap"}}>{[1000,2000,3000,5000].map(b=>(<button key={b} onClick={()=>setBudget(b)} style={{padding:"6px 14px",borderRadius:6,border:"none",cursor:"pointer",fontWeight:700,background:budget===b?"#ffd740":"#1e2d4a",color:budget===b?"#000":"#8899bb"}}>${b.toLocaleString()}</button>))}</div></div><button onClick={runGuide} disabled={guideLoading} style={{width:"100%",padding:12,background:"linear-gradient(90deg,#00c853,#007a33)",border:"none",borderRadius:8,fontWeight:800,fontSize:14,cursor:"pointer",marginBottom:12,color:"#fff"}}>{guideLoading?"⏳ Building Plan...":"📘 Get Investment Plan"}</button>{guideResult&&<div style={{background:"#1e2d4a",borderRadius:8,padding:14,fontSize:13,lineHeight:1.6,color:"#ccd6f6",whiteSpace:"pre-wrap"}}>{guideResult}</div>}</div>)}
                {activeTab==="options"&&(<div style={{background:"#0d1f3c",borderRadius:12,padding:16}}><div style={{color:"#ffd740",fontSize:13,fontWeight:800,marginBottom:12}}>⚡ Options Analysis</div><button onClick={runOptions} disabled={optionsLoading} style={{width:"100%",padding:12,background:"linear-gradient(90deg,#7c4dff,#4527a0)",border:"none",borderRadius:8,fontWeight:800,fontSize:14,cursor:"pointer",marginBottom:12,color:"#fff"}}>{optionsLoading?"⏳ Analyzing Options...":"⚡ Analyze Options"}</button>{optionsResult&&<div style={{background:"#1e2d4a",borderRadius:8,padding:14,fontSize:13,lineHeight:1.6,color:"#ccd6f6",whiteSpace:"pre-wrap"}}>{optionsResult}</div>}</div>)}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
