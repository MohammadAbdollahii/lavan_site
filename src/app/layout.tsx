import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource/vazirmatn/400.css";
import "@fontsource/vazirmatn/500.css";
import "@fontsource/vazirmatn/600.css";
import "@fontsource/vazirmatn/700.css";
import "@fontsource/vazirmatn/800.css";
import "@fontsource/vazirmatn/900.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "فریمان شاپ | دنیای تکنولوژی به سبک تو",
  description: "فروشگاه تخصصی لپ‌تاپ، قطعات کامپیوتر و لوازم جانبی؛ تجربه‌ای متفاوت از خرید تکنولوژی در فریمان شاپ.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: `(function(){var t;try{t=localStorage.getItem("fariman-theme")}catch(e){};if(t!=="dark"&&t!=="light")t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t})()` }} /></head>
      <body>{children}</body>
    </html>
  );
}
