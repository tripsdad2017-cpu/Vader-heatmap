"use client";

import { useRef, useEffect } from "react";
import { heatColor, fmt, fmtK } from "./constants";

export default function HeatmapCanvas({ book, midPrice, candles, width, height }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!ref.current || !book || !candles.length || width < 10 || height < 10) return;
    const cvs = ref.current;
    const ctx = cvs.getContext("2d");
    cvs.width  = width;
    cvs.height = height;

    const LEVELS = book.asks.length;
    const CW     = Math.max(7, Math.floor((width * 0.63) / candles.length));
    const CHARTW = CW * candles.length;
    const DOMW   = width - CHARTW - 2;
    const ALL    = [...book.asks, ...book.bids];
    const maxSize = Math.max(...ALL.map(l => l.size), 1);

    const allP = candles.flatMap(c => [c.h, c.l]).concat(ALL.map(l => l.price));
    const minP = Math.min(...allP) - 0.15;
    const maxP = Math.max(...allP) + 0.15;
    const rng  = maxP - minP || 1;
    const toY  = p => height - ((p - minP) / rng) * height;

    // Background
    ctx.fillStyle = "#040408";
    ctx.fillRect(0, 0, width, height);

    // Grid
    ctx.strokeStyle = "#0c0c1c"; ctx.lineWidth = 1;
    for (let i = 0; i <= 12; i++) {
      const y = (i / 12) * height;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
    }

    // Heatmap bands
    ALL.forEach(lvl => {
      const ratio = lvl.size / maxSize;
      const y     = toY(lvl.price);
      const bh    = Math.max(2, height / (LEVELS * 2) * 0.72);
      const col   = heatColor(ratio);

      const grad = ctx.createLinearGradient(0, 0, CHARTW, 0);
      grad.addColorStop(0,    "transparent");
      grad.addColorStop(0.08, col);
      grad.addColorStop(0.92, col);
      grad.addColorStop(1,    "transparent");
      ctx.fillStyle = grad;
      ctx.fillRect(0, y - bh/2, CHARTW, bh);

      if (lvl.isWall) {
        ctx.fillStyle = col;
        ctx.fillRect(0, y - bh/2, CHARTW, bh);
        ctx.globalAlpha = 0.75;
        ctx.fillStyle = "#fff";
        ctx.font = "bold 7px 'Share Tech Mono'";
        ctx.fillText(`◆ WALL ${fmtK(lvl.size)}`, 6, y - 2);
        ctx.globalAlpha = 1;
      }
    });

    // Candles
    candles.forEach((c, i) => {
      const x   = i * CW;
      const oY  = toY(c.o), cY = toY(c.c), hY = toY(c.h), lY = toY(c.l);
      const bull = c.c >= c.o;
      const col  = bull ? "#00ffcc" : "#ff3366";

      ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.globalAlpha = 0.55;
      ctx.beginPath(); ctx.moveTo(x + CW/2, hY); ctx.lineTo(x + CW/2, lY); ctx.stroke();

      ctx.globalAlpha = 0.92; ctx.fillStyle = col;
      ctx.fillRect(x + 1, Math.min(oY, cY), CW - 2, Math.max(Math.abs(cY - oY), 1));
      ctx.globalAlpha = 1;
    });

    // Price dashed line
    const midY = toY(midPrice);
    ctx.setLineDash([3, 4]); ctx.strokeStyle = "#ffffff44"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, midY); ctx.lineTo(CHARTW, midY); ctx.stroke();
    ctx.setLineDash([]);

    // DOM panel
    ctx.fillStyle = "#050510";
    ctx.fillRect(CHARTW + 2, 0, DOMW, height);

    ALL.forEach(lvl => {
      const ratio  = lvl.size / maxSize;
      const y      = toY(lvl.price);
      const bh     = Math.max(3, height / (LEVELS * 2) * 0.78);
      const isAsk  = lvl.price > midPrice;
      const col    = heatColor(ratio);

      ctx.fillStyle = col;
      ctx.fillRect(CHARTW + 2, y - bh/2, ratio * (DOMW - 54), bh);

      ctx.fillStyle = isAsk ? "#ff336688" : "#00ffcc88";
      ctx.font = "9px 'Share Tech Mono'";
      ctx.fillText(fmt(lvl.price), CHARTW + DOMW - 50, y + 3);

      ctx.fillStyle = lvl.isWall ? "#ffffff" : "#444466";
      ctx.font = lvl.isWall ? "bold 8px 'Share Tech Mono'" : "7px 'Share Tech Mono'";
      ctx.fillText(fmtK(lvl.size), CHARTW + DOMW - 86, y + 3);
    });

    // Price badge
    ctx.fillStyle = "#00ffcc";
    ctx.fillRect(CHARTW + 2, midY - 9, DOMW, 18);
    ctx.fillStyle = "#040408";
    ctx.font = "bold 9px 'Share Tech Mono'";
    ctx.fillText(fmt(midPrice), CHARTW + DOMW/2 - 20, midY + 4);

  }, [book, midPrice, candles, width, height]);

  return (
    <canvas
      ref={ref}
      style={{ display: "block", width: "100%", height: "100%" }}
    />
  );
}
