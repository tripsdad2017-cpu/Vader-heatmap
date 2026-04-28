# ◈ VADER Liquidity Heatmap v2.2
**ChartVaders — Real-Time Order Flow Heatmap**

Bookmap-style liquidity wall visualization for SPY, QQQ, IWM, TSLA, NVDA, AMD, PLTR, INTC, MU.
Powered by Tradier API with a secure Next.js server-side proxy (no CORS issues).

---

## 🚀 Deploy to Vercel (10 minutes)

### Step 1 — Upload to GitHub
1. Go to **github.com** → click **New repository**
2. Name it `vader-heatmap` → click **Create repository**
3. On the next page, click **uploading an existing file**
4. Drag the entire `vader-heatmap` folder contents into the upload area
5. Click **Commit changes**

### Step 2 — Deploy on Vercel
1. Go to **vercel.com** → Sign up free (use your GitHub account)
2. Click **Add New → Project**
3. Select your `vader-heatmap` repo
4. Leave all settings as default — Vercel auto-detects Next.js
5. Click **Deploy**
6. Wait ~2 minutes → Vercel gives you a live URL like `vader-heatmap.vercel.app`

### Step 3 — Go Live
1. Open your Vercel URL in a browser
2. Go to **web.tradier.com/user/api** → copy your Sandbox token
3. Paste it into the VADER setup screen → hit **Connect Live**
4. Open TradingView on your main monitor, VADER on the side

---

## 📡 Data Sources

| Mode | Data | Delay |
|------|------|-------|
| Sandbox (free) | Real market quotes | 15 min |
| Live (funded account) | Real-time quotes | Real-time |
| Sim | Simulated | None |

---

## 🏗 Project Structure

```
vader-heatmap/
├── src/app/
│   ├── page.js                    # Entry point
│   ├── layout.js                  # HTML shell + Google Fonts
│   ├── globals.css                # Global styles + animations
│   ├── api/tradier/route.js       # ← Server-side Tradier proxy (fixes CORS)
│   └── components/
│       ├── VADERApp.js            # Root app state (setup → dashboard)
│       ├── SetupScreen.js         # Token input + account type
│       ├── Dashboard.js           # Main heatmap dashboard
│       ├── HeatmapCanvas.js       # Canvas renderer
│       └── constants.js           # Tickers, helpers, sim engine
├── package.json
├── next.config.js
└── README.md
```

---

## 🔑 Why It Works (No CORS)

The browser calls `/api/tradier` → Next.js API route (server-side) calls Tradier → returns data.
Tradier never sees a browser request, so CORS headers don't apply. Your token stays server-side.

---

## 🎯 How To Use Alongside TradingView

1. Spot a **5mH zone, FVG, or B&R setup** on TradingView
2. Check VADER — is there a **yellow/orange wall** at that price level?
3. **Wall present** = institutional order sitting there = high-conviction entry
4. **Wall getting eaten** (size dropping tick by tick) = absorption = momentum play
5. **No wall** = lighter conviction, tighten your stop

---

*ChartVaders — VADER Heatmap v2.2*
