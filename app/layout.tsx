import type { Metadata } from "next";
import "./globals.css";

/* Spotify風ストップウォッチアプリのメタデータ */
export const metadata: Metadata = {
  title: "Stopwatch | Spotify Style",
  description: "A stylish Spotify-inspired stopwatch app",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja" className="h-full">
      {/* ダークテーマをbodyに適用 */}
      <body className="min-h-full flex flex-col" style={{ backgroundColor: "#121212", color: "#FFFFFF" }}>
        {children}
      </body>
    </html>
  );
}
