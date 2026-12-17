"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import ThemeToggle from "@/components/theme-toggle";
import { categories, formatPrice, type Product } from "@/lib/catalog";

type Form = { id?: string; title: string; category: string; description: string; image: string; price: string; oldPrice: string; stock: string; availability: string; visible: boolean };
const empty: Form = { title: "", category: categories[0].id, description: "", image: "/images/product-placeholder.svg", price: "", oldPrice: "", stock: "0", availability: "out_of_stock", visible: true };
const toForm = (p: Product): Form => ({ id: p.id, title: p.title, category: p.category, description: p.description, image: p.image, price: String(p.price), oldPrice: String(p.oldPrice), stock: String(p.stock), availability: p.availability, visible: p.visible });

export default function AdminPanel() {
  const [state, setState] = useState<"checking" | "login" | "ready">("checking");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [items, setItems] = useState<Product[]>([]);
  const [query, setQuery] = useState("");
  const [form, setForm] = useState<Form | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      const response = await fetch("/api/admin/products", { cache: "no-store" });
      if (response.status === 401 || response.status === 403) { setState("login"); return; }
      if (!response.ok) throw new Error("دریافت محصولات امکان‌پذیر نبود.");
      const result = await response.json();
      setItems(result.products); setState("ready");
    } catch { setMessage("ارتباط با سرور یا دیتابیس برقرار نشد."); setState("login"); }
  }
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/admin/products", { cache: "no-store", signal: controller.signal })
      .then(async response => {
        if (response.status === 401 || response.status === 403) { setState("login"); return; }
        if (!response.ok) throw new Error("Cannot load products");
        const result = await response.json();
        setItems(result.products); setState("ready");
      })
      .catch(() => { if (!controller.signal.aborted) { setMessage("ارتباط با سرور یا دیتابیس برقرار نشد."); setState("login"); } });
    return () => controller.abort();
  }, []);
  async function login(event: FormEvent) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setPassword(""); await load();
    } catch (error) { setMessage(error instanceof Error ? error.message : "ورود امکان‌پذیر نبود."); }
    finally { setBusy(false); }
  }
  async function logout() {
    setBusy(true);
    try {
      const response = await fetch("/api/admin/logout", { method: "POST" });
      if (!response.ok) throw new Error("خروج انجام نشد.");
      setItems([]); setForm(null); setMessage(""); setState("login");
    } catch { setMessage("خروج انجام نشد؛ دوباره تلاش کنید."); }
    finally { setBusy(false); }
  }
  async function save(event: FormEvent) {
    event.preventDefault(); if (!form) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/admin/products", { method: form.id ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, price: Number(form.price), oldPrice: Number(form.oldPrice || form.price), stock: Number(form.stock) }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "ذخیره انجام نشد.");
      setForm(null); await load(); setMessage("محصول ذخیره شد.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "ذخیره انجام نشد."); }
    finally { setBusy(false); }
  }
  const change = (patch: Partial<Form>) => setForm(current => current ? { ...current, ...patch } : current);
  const filtered = items.filter(p => p.title.toLowerCase().includes(query.toLowerCase().trim()) || p.id.toLowerCase().includes(query.toLowerCase().trim()));
  return <main className="admin-page" dir="rtl"><div className="admin-shell"><header className="admin-header"><div><Link href="/">← بازگشت به فروشگاه</Link><h1>مدیریت فریمان شاپ</h1></div><div className="admin-header-actions"><ThemeToggle />{state === "ready" && <button type="button" className="admin-secondary" disabled={busy} onClick={logout}>خروج</button>}</div></header>
    {message && <p className="admin-message" role="status">{message}</p>}
    {state === "checking" ? <p>در حال بررسی ورود...</p> : state === "login" ? <form className="admin-card admin-login" onSubmit={login}><h2>ورود مدیر</h2><p>ورود مدیر از حساب مشتری جداست.</p><label>نام کاربری<input required autoComplete="username" value={username} onChange={e => setUsername(e.target.value)} /></label><label>رمز عبور<input required type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} /></label><button className="admin-primary" disabled={busy}>ورود</button></form> : <>
    {form && <form className="admin-card admin-form" onSubmit={save}><div className="admin-row"><h2>{form.id ? "ویرایش محصول" : "محصول جدید"}</h2><button type="button" className="admin-secondary" onClick={() => setForm(null)}>انصراف</button></div>
      <div className="admin-fields"><label>نام محصول<input required maxLength={250} value={form.title} onChange={e => change({ title: e.target.value })} /></label><label>دسته‌بندی<select value={form.category} onChange={e => change({ category: e.target.value })}>{categories.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label><label>قیمت فروش (تومان)<input required type="number" min="0" max="2147483647" step="1" value={form.price} onChange={e => change({ price: e.target.value })} /></label><label>قیمت قبل از تخفیف (تومان)<input type="number" min="0" max="2147483647" step="1" value={form.oldPrice} onChange={e => change({ oldPrice: e.target.value })} placeholder="اگر تخفیف ندارد خالی بگذارید" /></label><label>تعداد موجودی<input required type="number" min="0" max="2147483647" step="1" value={form.stock} onChange={e => change({ stock: e.target.value })} /></label><label>وضعیت<select value={form.availability} onChange={e => change({ availability: e.target.value })}><option value="available">موجود</option><option value="out_of_stock">ناموجود</option><option value="contact">تماس بگیرید</option></select></label><label className="admin-full">آدرس عکس (لینک HTTPS یا مسیر محلی)<input required value={form.image} onChange={e => change({ image: e.target.value })} dir="ltr" /></label><label className="admin-full">توضیحات<textarea rows={4} maxLength={4000} value={form.description} onChange={e => change({ description: e.target.value })} /></label><label className="admin-check"><input type="checkbox" checked={form.visible} onChange={e => change({ visible: e.target.checked })} /> نمایش محصول در فروشگاه</label></div><p className="admin-hint">برای پنهان‌کردن محصول، گزینه نمایش را بردارید. ثبت سفارش موجودی را کم می‌کند.</p><button className="admin-primary" disabled={busy}>ذخیره محصول</button></form>}
    <section className="admin-card"><div className="admin-row"><h2>محصولات ({items.length.toLocaleString("fa-IR")})</h2><button type="button" className="admin-primary" onClick={() => { setForm({ ...empty }); setMessage(""); window.scrollTo({ top: 0, behavior: "smooth" }); }}>+ محصول جدید</button></div><label className="admin-search">جستجوی محصول<input value={query} onChange={e => setQuery(e.target.value)} placeholder="نام یا شناسه محصول" /></label><div className="admin-list">{filtered.map(p => <div className="admin-item" key={p.id}><div><strong>{p.title}</strong><small>{p.visible ? "نمایش در فروشگاه" : "مخفی"} · {p.availability === "contact" ? "تماس بگیرید" : p.availability === "available" && p.stock > 0 ? `موجودی: ${p.stock.toLocaleString("fa-IR")}` : "ناموجود"} · {formatPrice(p.price)} تومان</small></div><button type="button" className="admin-secondary" onClick={() => { setForm(toForm(p)); setMessage(""); window.scrollTo({ top: 0, behavior: "smooth" }); }}>ویرایش</button></div>)}{filtered.length === 0 && <p>محصولی پیدا نشد.</p>}</div></section></>}
    </div></main>;
}
