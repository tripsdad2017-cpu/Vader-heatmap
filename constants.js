export const TICKERS = [
  { sym:"SPY",  base:512.48, vol:"HIGH", type:"ETF"   },
  { sym:"QQQ",  base:438.22, vol:"HIGH", type:"ETF"   },
  { sym:"IWM",  base:198.44, vol:"MED",  type:"ETF"   },
  { sym:"TSLA", base:248.76, vol:"HIGH", type:"STOCK" },
  { sym:"NVDA", base:118.32, vol:"HIGH", type:"STOCK" },
  { sym:"AMD",  base:102.88, vol:"MED",  type:"STOCK" },
  { sym:"PLTR", base:24.56,  vol:"MED",  type:"STOCK" },
  { sym:"INTC", base:21.44,  vol:"LOW",  type:"STOCK" },
  { sym:"MU",   base:88.12,  vol:"MED",  type:"STOCK" },
];

export const SYM_LIST   = TICKERS.map(t => t.sym);
export const TICKER_MAP = Object.fromEntries(TICKERS.map(t => [t.sym, t]));
export const VOL_MULT   = { HIGH:1.8, MED:1.0, LOW:0.5 };

export const rand  = (a, b) => Math.random() * (b - a) + a;
export const randI = (a, b) => Math.floor(rand(a, b));
export const fmt   = (n, d = 2) => Number(n).toFixed(d);
export const fmtK  = n => n >= 1e6 ? `${(n/1e6).toFixed(1)}M` : n >= 1e3 ? `${(n/1e3).toFixed(0)}K` : `${n}`;

export function heatColor(ratio) {
  if (ratio < 0.25) {
    const t = ratio / 0.25;
    return `rgba(0,${Math.floor(t*80)},${Math.floor(t*120)},${0.3 + t*0.35})`;
  } else if (ratio < 0.55) {
    const t = (ratio - 0.25) / 0.3;
    return `rgba(0,${Math.floor(80+t*175)},${Math.floor(120+t*135)},${0.65 + t*0.2})`;
  } else if (ratio < 0.78) {
    const t = (ratio - 0.55) / 0.23;
    return `rgba(${Math.floor(t*255)},${Math.floor(255-t*55)},${Math.floor(255-t*255)},${0.85 + t*0.1})`;
  } else {
    const t = (ratio - 0.78) / 0.22;
    return `rgba(255,${Math.floor(200-t*200)},0,0.97)`;
  }
}

export function simBook(mid, levels = 14, volMult = 1) {
  const asks = [], bids = [];
  for (let i = 1; i <= levels; i++) {
    const isWallA = Math.random() > 0.83;
    const isWallB = Math.random() > 0.83;
    const sA = isWallA ? randI(50000,180000)*volMult : randI(500,18000)*volMult;
    const sB = isWallB ? randI(50000,180000)*volMult : randI(500,18000)*volMult;
    asks.push({ price: +(mid + i*0.01).toFixed(2), size: Math.floor(sA), isWall: isWallA });
    bids.push({ price: +(mid - i*0.01).toFixed(2), size: Math.floor(sB), isWall: isWallB });
  }
  return { asks, bids };
}

export function simCandles(base, count = 55) {
  const out = []; let p = base * rand(0.97, 1.03); const now = Date.now();
  for (let i = count; i >= 0; i--) {
    const o = p, c = Math.max(p + rand(-0.9, 0.9), 1);
    out.push({ t: now - i*60000, o, h: Math.max(o,c)+rand(0,0.5), l: Math.min(o,c)-rand(0,0.5), c, vol: randI(10000,220000) });
    p = c;
  }
  return out;
}
