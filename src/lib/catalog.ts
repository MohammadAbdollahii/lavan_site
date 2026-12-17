import type { products } from "@/db/schema";

export type Product = typeof products.$inferSelect;

export const categories = [
  { id: "mobile-accessories", label: "لوازم جانبی موبایل و تبلت", hint: "لوازم همراه", image: "/images/product-headphones.webp" },
  { id: "computer", label: "کامپیوتر و تجهیزات جانبی", hint: "برای کار و بازی", image: "/images/product-keyboard.webp" },
  { id: "digital", label: "کالای دیجیتال", hint: "دنیای دیجیتال", image: "/images/product-laptop.webp" },
  { id: "mouse", label: "ماوس (موشواره)", hint: "کنترل دقیق", image: "/images/product-mouse.webp" },
  { id: "network", label: "تجهیزات شبکه", hint: "همیشه متصل", image: "/images/product-gpu.webp" },
  { id: "monitor", label: "مانیتور", hint: "تصویر متفاوت", image: "/images/product-monitor.webp" },
] as const;

export const formatPrice = (value: number) => new Intl.NumberFormat("fa-IR").format(value);
export const formatDigits = (value: number | string) => String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);
