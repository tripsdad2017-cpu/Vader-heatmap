import "./globals.css";

export const metadata = {
  title: "VADER Liquidity Heatmap | ChartVaders",
  description: "Real-time order flow heatmap for SPY, QQQ, TSLA, NVDA and more.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Share+Tech+Mono&family=Rajdhani:wght@400;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
