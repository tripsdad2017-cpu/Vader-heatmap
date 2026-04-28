"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import HeatmapCanvas from "./HeatmapCanvas";
import {
  TICKERS, SYM_LIST, TICKER_MAP, VOL_MULT,
  rand, randI, fmt, fmtK,
  simBook, simCandles,
} from "./constants";

export default function Dashboard({ token, env, mode, onDisconnect }) {
  const [activeSym,   setActiveSym]   = useState("SPY");
  const [prices,      setPrices]      = useState(() => Object.fromEntries(TICKERS.map(t => [t.sym, t.base])));
  const [prevPrices,  setPrevPrices]  = useState(() => Object.fromEntries(TICKERS.map(t => [t.sym, t.base])));
  const [books,       setBooks]       = useState(() => Object.fromEntries(TICKERS.map(t => [t.sym, simBook(t.base, 14, VOL_MULT[t.vol])])));
  const [candles,     setCandles]     = useState(() => Object.fromEntries(TICKERS.map(t => [t.sym, simCandles(t.base, 55)])));
  const [walls,       setWalls]       = useState([]);
  const [alerts,      setAlerts]      = useState([]);
  const [connStatus,  setConnStatus]  = useState(mode === "live" ? "CONNECTING" : "SIM");
  const [lastUpdate,  setLastUpdate]  = useState(Date.now());
  const [errMsg,      setErrMsg]      = useState("");
  const containerRef = useRef(null);
  const [dims,        setDims]        = useState({ w: 900, h: 460 });

  // Resize observer
  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver(entries => {
      for (const e of entries)
        setDims({ w: Math.floor(e.contentRect.width), h: Math.floor(e.contentRect.height) });
    });
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  // ── Apply quote map to state ──────────────────────────────────────────────
  const applyQuotes = useCallback((quoteMap) => {
    const newWalls = [], newAlerts = [];

    setPrevPrices(prev => ({ ...prev, ...Object.fromEntries(Object.keys(quoteMap).map(s => [s, prev[s]])) }));

    setPrices(prev => {
      const next = { ...prev };
      Object.entries(quoteMap).forEach(([sym, q]) => {
        const price = parseFloat(q.last || q.bid || q.ask || prev[sym] || TICKER_MAP[sym]?.base || 0);
        if (isNaN(price) || price <= 0) return;
        next[sym] = price;

        const t   = TICKER_MAP[sym];
        const vm  = t ? VOL_MULT[t.vol] : 1;
        const book = simBook(price, 14, vm);

        // Overlay real top-of-book if available
        const bid   = parseFloat(q.bid  || price - 0.01);
        const ask   = parseFloat(q.ask  || price + 0.01);
        const bidSz = parseInt(q.bidsize || q.bid_size || randI(100, 5000)) * 100;
        const askSz = parseInt(q.asksize || q.ask_size || randI(100, 5000)) * 100;
        if (book.bids[0]) book.bids[0] = { ...book.bids[0], price: bid, size: bidSz };
        if (book.asks[0]) book.asks[0] = { ...book.asks[0], price: ask, size: askSz };

        setBooks(b => ({ ...b, [sym]: book }));

        // Wall detection
        [...book.asks, ...book.bids].forEach(lvl => {
          if (lvl.isWall) {
            const side = lvl.price > price ? "ASK" : "BID";
            newWalls.push({ sym, price: lvl.price, size: lvl.size, side });
            if (lvl.size > 80000) {
              newAlerts.push({
                id: Math.random(),
                text: `⚡ ${sym} MEGA WALL ${fmtK(lvl.size)} @ ${fmt(lvl.price)} [${side}]`,
                color: side === "ASK" ? "#ff3366" : "#00ffcc",
              });
            }
          }
        });

        // Append candle tick
        setCandles(c => {
          const arr = c[sym] || [];
          if (!arr.length) return c;
          const last = { ...arr[arr.length - 1], c: price, h: Math.max(arr[arr.length-1].h, price), l: Math.min(arr[arr.length-1].l, price) };
          return { ...c, [sym]: [...arr.slice(0, -1), last] };
        });
      });

      setWalls(newWalls.slice(0, 8));
      if (newAlerts.length) setAlerts(a => [...newAlerts, ...a].slice(0, 5));
      setLastUpdate(Date.now());
      return next;
    });
  }, []);

  // ── LIVE polling via /api/tradier proxy ───────────────────────────────────
  useEffect(() => {
    if (mode !== "live" || !token) return;
    let cancelled = false;

    const poll = async () => {
      try {
        const res  = await fetch(`/api/tradier?token=${encodeURIComponent(token)}&symbols=${SYM_LIST.join(",")}&env=${env}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
        const quotes = data?.quotes?.quote;
        if (!quotes) throw new Error("No quote data");
        const arr = Array.isArray(quotes) ? quotes : [quotes];
        const qmap = Object.fromEntries(arr.map(q => [q.symbol, q]));
        if (!cancelled) { applyQuotes(qmap); setConnStatus("LIVE"); setErrMsg(""); }
      } catch (e) {
        if (!cancelled) { setConnStatus("ERR"); setErrMsg(e.message); }
      }
    };

    poll();
    const iv = setInterval(poll, 2500);
    return () => { cancelled = true; clearInterval(iv); };
  }, [mode, token, env, applyQuotes]);

  // ── SIM tick engine ───────────────────────────────────────────────────────
  useEffect(() => {
    if (mode !== "sim") return;
    const iv = setInterval(() => {
      const qmap = {};
      TICKERS.forEach(t => {
        setPrices(p => {
          const move  = rand(-0.1, 0.1) * (t.vol === "HIGH" ? 1.5 : t.vol === "MED" ? 1 : 0.55);
          const price = Math.max((p[t.sym] || t.base) + move, 1);
          qmap[t.sym] = { last: price, bid: price - 0.01, ask: price + 0.01, bidsize: randI(100, 5000), asksize: randI(100, 5000) };
          return p;
        });
      });
      setTimeout(() => applyQuotes(qmap), 0);
    }, 700);
    return () => clearInterval(iv);
  }, [mode, applyQuotes]);

  const activeTicker = TICKER_MAP[activeSym];
  const activePrice  = prices[activeSym]  || activeTicker.base;
  const prevPrice    = prevPrices[activeSym] || activeTicker.base;
  const priceUp      = activePrice >= prevPrice;
  const changePct    = ((activePrice - activeTicker.base) / activeTicker.base) * 100;

  const statusColor  = { LIVE:"#00ffcc", SIM:"#ffaa00", CONNECTING:"#8888ff", ERR:"#ff3366" }[connStatus] || "#ff3366";

  return (
    <div style={{ minHeight:"100vh", background:"#030306", display:"flex", flexDirection:"column", fontFamily:"'Share Tech Mono',monospace", color:"#cccce0" }}>

      {/* HEADER */}
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"9px 18px", borderBottom:"1px solid #0e0e22", background:"#050509", flexShrink:0 }}>
        <div style={{ display:"flex", alignItems:"center", gap:14 }}>
          <span style={{ fontSize:20, fontFamily:"'Rajdhani',sans-serif", fontWeight:700, color:"#00ffcc", letterSpacing:4 }}>◈ VADER</span>
          <span style={{ fontSize:9, color:"#222244", letterSpacing:3 }}>LIQUIDITY HEATMAP</span>
        </div>
        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
          <div style={{ width:7, height:7, borderRadius:"50%", background:statusColor, boxShadow:`0 0 8px ${statusColor}`, animation: connStatus==="LIVE"||connStatus==="SIM" ? "pulse 1.6s infinite" : "none" }} />
          <span style={{ fontSize:9, color:statusColor, letterSpacing:2 }}>{connStatus}</span>
          {connStatus === "LIVE" && <span style={{ fontSize:8, color:"#222244", marginLeft:4 }}>· TRADIER {env.toUpperCase()} · 2.5s POLL</span>}
          {connStatus === "ERR"  && <span style={{ fontSize:8, color:"#ff336688", marginLeft:4 }}>· {errMsg}</span>}
        </div>
        <div style={{ display:"flex", gap:10, alignItems:"center" }}>
          <span style={{ fontSize:8, color:"#111133" }}>{new Date(lastUpdate).toLocaleTimeString("en-US",{hour12:false})}</span>
          <button onClick={onDisconnect} style={{ padding:"4px 10px", background:"transparent", border:"1px solid #1a1a2e", borderRadius:3, color:"#444466", fontFamily:"'Share Tech Mono',monospace", fontSize:8, cursor:"pointer", letterSpacing:1 }}>
            DISCONNECT
          </button>
        </div>
      </div>

      {/* ALERT BAR */}
      {alerts.length > 0 && (
        <div style={{ background:"#06060e", borderBottom:"1px solid #0e0e22", padding:"4px 18px", display:"flex", gap:28, overflow:"hidden", flexShrink:0 }}>
          {alerts.map(a => (
            <span key={a.id} style={{ fontSize:9, color:a.color, whiteSpace:"nowrap", letterSpacing:1, animation:"fadeIn 0.3s ease" }}>{a.text}</span>
          ))}
        </div>
      )}

      <div style={{ display:"flex", flex:1, overflow:"hidden", minHeight:0 }}>

        {/* SIDEBAR */}
        <div style={{ width:130, flexShrink:0, background:"#040408", borderRight:"1px solid #0e0e22", display:"flex", flexDirection:"column", gap:3, padding:6, overflowY:"auto" }}>
          {TICKERS.map(t => {
            const p    = prices[t.sym] || t.base;
            const chg  = ((p - t.base) / t.base) * 100;
            const up   = chg >= 0;
            const active = activeSym === t.sym;
            return (
              <div key={t.sym} onClick={() => setActiveSym(t.sym)} style={{
                padding:"7px 9px", cursor:"pointer", borderRadius:3,
                background: active ? "#0d0d20" : "#07070f",
                border: `1px solid ${active ? "#00ffcc33" : "#111122"}`,
                borderLeft: `3px solid ${active ? "#00ffcc" : up ? "#00ffcc22" : "#ff336622"}`,
                transition:"all 0.2s", animation:"slideRight 0.3s ease"
              }}>
                <div style={{ display:"flex", justifyContent:"space-between", marginBottom:2 }}>
                  <span style={{ fontSize:11, fontFamily:"'Rajdhani',sans-serif", fontWeight:700, color:active?"#00ffcc":"#aaaacc", letterSpacing:1 }}>{t.sym}</span>
                  <span style={{ fontSize:7, color:"#222244" }}>{t.type}</span>
                </div>
                <div style={{ fontSize:12, color:up?"#00ffcc":"#ff3366", fontWeight:700 }}>{fmt(p)}</div>
                <div style={{ fontSize:8, color:up?"#00ffcc55":"#ff336655", marginTop:2 }}>{up?"+":""}{fmt(chg,2)}%</div>
              </div>
            );
          })}
        </div>

        {/* MAIN CHART AREA */}
        <div style={{ flex:1, display:"flex", flexDirection:"column", overflow:"hidden", minWidth:0 }}>

          {/* Chart header */}
          <div style={{ display:"flex", alignItems:"center", gap:16, padding:"7px 16px", borderBottom:"1px solid #0e0e22", background:"#050509", flexShrink:0 }}>
            <span style={{ fontSize:20, fontFamily:"'Rajdhani',sans-serif", fontWeight:700, color:"#cccce0", letterSpacing:2 }}>{activeSym}</span>
            <span style={{ fontSize:9, color:"#222244" }}>{activeTicker?.type}</span>
            <span style={{ fontSize:22, color:priceUp?"#00ffcc":"#ff3366", fontWeight:700, textShadow:`0 0 16px ${priceUp?"#00ffcc":"#ff3366"}55` }}>
              {fmt(activePrice)}
            </span>
            <span style={{ fontSize:10, color:priceUp?"#00ffcc88":"#ff336688" }}>
              {priceUp?"▲+":"▼"}{fmt(Math.abs(changePct),2)}%
            </span>
            <div style={{ flex:1 }} />
            {/* Legend */}
            <div style={{ display:"flex", gap:8, alignItems:"center" }}>
              {[["THIN","#001a33"],["MOD","#006080"],["HEAVY","#00ffcc"],["WALL","#ffaa00"],["MEGA","#ff3300"]].map(([l,c])=>(
                <div key={l} style={{ display:"flex", alignItems:"center", gap:3 }}>
                  <div style={{ width:14, height:5, borderRadius:2, background:c }} />
                  <span style={{ fontSize:7, color:"#333355" }}>{l}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Heatmap canvas */}
          <div ref={containerRef} style={{ flex:1, position:"relative", overflow:"hidden", background:"#040408", minHeight:0 }}>
            <div style={{ position:"absolute", left:0, right:0, height:"2%", background:"linear-gradient(transparent,#00ffcc07,transparent)", animation:"scanline 4s linear infinite", pointerEvents:"none", zIndex:10 }} />
            <HeatmapCanvas
              book={books[activeSym]}
              midPrice={activePrice}
              candles={candles[activeSym] || []}
              width={dims.w}
              height={dims.h}
            />
          </div>
        </div>

        {/* RIGHT PANEL — Walls */}
        <div style={{ width:188, flexShrink:0, background:"#040408", borderLeft:"1px solid #0e0e22", display:"flex", flexDirection:"column" }}>
          <div style={{ padding:"9px 12px", borderBottom:"1px solid #0e0e22" }}>
            <span style={{ fontSize:9, color:"#333355", letterSpacing:2 }}>ACTIVE WALLS</span>
          </div>
          <div style={{ flex:1, overflowY:"auto", padding:"4px 0" }}>
            {walls.map((w, i) => {
              const col   = w.side === "ASK" ? "#ff3366" : "#00ffcc";
              const ratio = Math.min(w.size / 180000, 1);
              return (
                <div key={i} onClick={() => setActiveSym(w.sym)} style={{
                  padding:"7px 10px", marginBottom:1,
                  borderLeft:`3px solid ${col}`,
                  background:`${col}08`,
                  cursor:"pointer",
                  animation:"fadeIn 0.25s ease"
                }}>
                  <div style={{ display:"flex", justifyContent:"space-between", marginBottom:2 }}>
                    <span style={{ fontSize:11, fontFamily:"'Rajdhani',sans-serif", fontWeight:700, color:col }}>{w.sym}</span>
                    <span style={{ fontSize:8, color:col+"88", letterSpacing:1 }}>{w.side}</span>
                  </div>
                  <div style={{ fontSize:10, color:"#cccce0", marginBottom:3 }}>{fmt(w.price)}</div>
                  <div style={{ width:"100%", height:4, background:"#0a0a12", borderRadius:2, overflow:"hidden", marginBottom:2 }}>
                    <div style={{ width:`${ratio*100}%`, height:"100%", background:col, borderRadius:2, boxShadow:`0 0 6px ${col}`, transition:"width 0.4s", animation:"wallIn 0.4s ease" }} />
                  </div>
                  <div style={{ fontSize:8, color:"#555577" }}>{fmtK(w.size)} contracts</div>
                </div>
              );
            })}
            {walls.length === 0 && (
              <div style={{ padding:16, fontSize:9, color:"#222244", textAlign:"center" }}>SCANNING...</div>
            )}
          </div>

          {/* All tickers mini */}
          <div style={{ borderTop:"1px solid #0e0e22", padding:"8px 10px" }}>
            <div style={{ fontSize:8, color:"#1a1a33", letterSpacing:2, marginBottom:6 }}>ALL MARKETS</div>
            {TICKERS.map(t => {
              const p   = prices[t.sym] || t.base;
              const chg = ((p - t.base) / t.base) * 100;
              const up  = chg >= 0;
              return (
                <div key={t.sym} onClick={() => setActiveSym(t.sym)} style={{ display:"flex", justifyContent:"space-between", padding:"3px 0", cursor:"pointer", borderBottom:"1px solid #0a0a12" }}>
                  <span style={{ fontSize:9, color:activeSym===t.sym?"#00ffcc":"#444466" }}>{t.sym}</span>
                  <span style={{ fontSize:9, color:up?"#00ffcc77":"#ff336677" }}>{up?"+":""}{fmt(chg,2)}%</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* FOOTER */}
      <div style={{ padding:"5px 18px", borderTop:"1px solid #0e0e22", background:"#030306", display:"flex", justifyContent:"space-between", flexShrink:0 }}>
        <span style={{ fontSize:7, color:"#111133", letterSpacing:2 }}>CHARTVADERS — VADER HEATMAP v2.2</span>
        <span style={{ fontSize:7, color:"#111133" }}>
          {mode === "live" ? `LIVE · TRADIER ${env.toUpperCase()} API` : "SIMULATION MODE · CONNECT TRADIER FOR LIVE DATA"}
        </span>
        <span style={{ fontSize:7, color:"#111133" }}>{new Date().toLocaleTimeString("en-US",{hour12:false})} EST</span>
      </div>
    </div>
  );
}
