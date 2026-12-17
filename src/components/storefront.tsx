"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ArrowLeft, ArrowUpLeft, BadgeCheck, BadgePercent, Check, CheckCircle2, ChevronDown,
  ChevronLeft, Clock3, CreditCard, Headphones, Heart, LayoutGrid, Mail, Minus, PackageCheck,
  Phone, Plus, RefreshCcw, Search, ShieldCheck, ShoppingBag, SlidersHorizontal, Sparkles,
  Star, Trash2, Truck, UserRound, X, Zap,
} from "lucide-react";
import { categories, formatDigits, formatPrice, type Product } from "@/lib/catalog";
import ThemeToggle from "@/components/theme-toggle";

const illustrativeImages = new Set([
  "/images/product-laptop.webp", "/images/product-headphones.webp", "/images/product-gpu.webp",
  "/images/product-keyboard.webp", "/images/product-monitor.webp", "/images/product-mouse.webp",
]);

function isAvailable(product: Product) { return product.availability === "available" && product.stock > 0; }
function stockLabel(product: Product) { return product.availability === "contact" ? "تماس بگیرید" : isAvailable(product) ? "موجود در انبار" : "ناموجود"; }

const PRODUCTS_PER_PAGE = 12;

type Cart = Record<string, number>;
type SortMode = "featured" | "popular" | "newest";
type TrackedOrder = { orderNumber: string; status: string; total: number; createdAt: string };

function Brand({ light = false }: { light?: boolean }) {
  return (
    <a href="#top" className={`brand ${light ? "brand-light" : ""}`} aria-label="فریمان شاپ، صفحه اصلی">
      <span className="brand-mark" aria-hidden="true">F</span>
      <span className="brand-word"><strong>فریمان شاپ<span>.</span></strong><small>FARIMAN SHOP</small></span>
    </a>
  );
}

function normalizeSearch(value: string) {
  return value.toLowerCase().replace(/ي/g, "ی").replace(/ك/g, "ک").trim();
}

export default function Storefront({ initialProducts }: { initialProducts: Product[] }) {
  const [query, setQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(PRODUCTS_PER_PAGE);
  const [activeCategory, setActiveCategory] = useState("all");
  const [sort, setSort] = useState<SortMode>("featured");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [cart, setCart] = useState<Cart>({});
  const [hydrated, setHydrated] = useState(false);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkout, setCheckout] = useState(false);
  const [completedOrder, setCompletedOrder] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const [loginPhone, setLoginPhone] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [trackingOpen, setTrackingOpen] = useState(false);
  const [trackingCode, setTrackingCode] = useState("");
  const [trackingPhone, setTrackingPhone] = useState("");
  const [trackedOrder, setTrackedOrder] = useState<TrackedOrder | null>(null);
  const [trackingError, setTrackingError] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [orderError, setOrderError] = useState("");
  const [ordering, setOrdering] = useState(false);
  const [tracking, setTracking] = useState(false);
  const [email, setEmail] = useState("");
  const [newsletterMessage, setNewsletterMessage] = useState("");
  const [newsletterLoading, setNewsletterLoading] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    try {
      const savedCart = JSON.parse(localStorage.getItem("techzone-cart") || "{}");
      const savedFavorites = JSON.parse(localStorage.getItem("techzone-favorites") || "[]");
      if (savedCart && typeof savedCart === "object" && !Array.isArray(savedCart)) {
        const safeCart: Cart = {};
        for (const [id, amount] of Object.entries(savedCart)) {
          const product = initialProducts.find((item) => item.id === id);
          if (product && isAvailable(product) && typeof amount === "number" && Number.isInteger(amount) && amount > 0) {
            safeCart[id] = Math.min(amount, 10, product.stock);
          }
        }
        setCart(safeCart);
      }
      if (Array.isArray(savedFavorites)) {
        setFavorites(savedFavorites.filter((id): id is string => typeof id === "string" && initialProducts.some((product) => product.id === id)));
      }
    } catch {
      // A fresh basket is used if the browser has invalid saved data.
    }
    setHydrated(true);
  }, [initialProducts]);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem("techzone-cart", JSON.stringify(cart));
    localStorage.setItem("techzone-favorites", JSON.stringify(favorites));
  }, [cart, favorites, hydrated]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(""), 2800);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const cartItems = useMemo(() => initialProducts.filter((product) => cart[product.id] > 0), [cart, initialProducts]);
  const cartCount = cartItems.reduce((sum, product) => sum + cart[product.id], 0);
  const cartTotal = cartItems.reduce((sum, product) => sum + product.price * cart[product.id], 0);

  const filteredProducts = useMemo(() => {
    const term = normalizeSearch(query);
    const filtered = initialProducts.filter((product) => {
      const matchesCategory = activeCategory === "all" || product.category === activeCategory;
      const matchesFavorite = !favoritesOnly || favorites.includes(product.id);
      const matchesSearch = !term || normalizeSearch(`${product.title} ${product.categoryLabel} ${product.description}`).includes(term);
      return matchesCategory && matchesFavorite && matchesSearch;
    });
    if (sort === "popular") return [...filtered].sort((a, b) => b.reviews - a.reviews);
    if (sort === "newest") return [...filtered].sort((a, b) => b.position - a.position);
    return filtered;
  }, [activeCategory, favorites, favoritesOnly, initialProducts, query, sort]);

  const scrollToProducts = () => window.setTimeout(() => document.getElementById("products")?.scrollIntoView({ behavior: "smooth", block: "start" }), 20);
  const chooseCategory = (category: string, chosenSort: SortMode = "featured") => {
    setVisibleCount(PRODUCTS_PER_PAGE);
    setActiveCategory(category);
    setFavoritesOnly(false);
    setQuery("");
    setSort(chosenSort);
    setCategoryOpen(false);
    scrollToProducts();
  };
  const showFavorites = () => {
    setVisibleCount(PRODUCTS_PER_PAGE);
    setActiveCategory("all");
    setQuery("");
    setFavoritesOnly(true);
    setCategoryOpen(false);
    scrollToProducts();
  };
  const toggleFavorite = (id: string) => {
    const alreadySaved = favorites.includes(id);
    setFavorites((current) => alreadySaved ? current.filter((item) => item !== id) : [...current, id]);
    setToast(alreadySaved ? "از علاقه‌مندی‌ها حذف شد" : "به علاقه‌مندی‌های شما اضافه شد");
  };
  const addToCart = (product: Product) => {
    if (!isAvailable(product)) { setToast("این کالا قابل سفارش نیست"); return; }
    if ((cart[product.id] || 0) >= Math.min(10, product.stock)) {
      setToast("حداکثر تعداد این کالا در سبد خرید است");
      return;
    }
    setCart((current) => ({ ...current, [product.id]: (current[product.id] || 0) + 1 }));
    setToast("محصول به سبد خرید اضافه شد");
  };
  const changeQuantity = (id: string, change: number) => {
    setCart((current) => {
      const next = { ...current };
      const quantity = (next[id] || 0) + change;
      if (quantity <= 0) delete next[id];
      else {
        const product = initialProducts.find((item) => item.id === id);
        if (!product || !isAvailable(product)) delete next[id];
        else next[id] = Math.min(10, quantity, product.stock);
      }
      return next;
    });
  };
  const submitLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const phone = loginPhone.replace(/[۰-۹٠-٩]/g, (digit) => {
      const code = digit.charCodeAt(0);
      return String(code >= 0x06f0 ? code - 0x06f0 : code - 0x0660);
    }).replace(/[\s-]/g, "");
    if (!/^09[0-9]{9}$/.test(phone)) {
      setLoginError("لطفاً یک شماره موبایل معتبر ایرانی وارد کنید.");
      return;
    }
    setLoginLoading(true);
    setLoginError("");
    try {
      const response = await fetch("/api/auth/request-code", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const result = await response.json();
      // This route is intentionally unavailable until the SMS provider is connected.
      setLoginError(result.error || "ارسال کد در حال حاضر امکان‌پذیر نیست.");
    } catch {
      setLoginError("ارتباط با سرور برقرار نشد. لطفاً دوباره تلاش کنید.");
    } finally {
      setLoginLoading(false);
    }
  };
  const closeCart = () => {
    setCartOpen(false);
    setCheckout(false);
    setCompletedOrder("");
    setOrderError("");
  };

  const submitOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setOrdering(true);
    setOrderError("");
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: customerName,
          phone: customerPhone,
          address: customerAddress,
          items: cartItems.map((product) => ({ id: product.id, quantity: cart[product.id] })),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "ثبت سفارش انجام نشد.");
      setCompletedOrder(data.orderNumber);
      setCart({});
      setCustomerName("");
      setCustomerPhone("");
      setCustomerAddress("");
    } catch (error) {
      setOrderError(error instanceof Error ? error.message : "مشکلی پیش آمد. دوباره تلاش کنید.");
    } finally {
      setOrdering(false);
    }
  };

  const submitTracking = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTracking(true);
    setTrackingError("");
    setTrackedOrder(null);
    try {
      const response = await fetch("/api/orders/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber: trackingCode, phone: trackingPhone }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "سفارش پیدا نشد.");
      setTrackedOrder(data.order);
    } catch (error) {
      setTrackingError(error instanceof Error ? error.message : "مشکلی پیش آمد. دوباره تلاش کنید.");
    } finally {
      setTracking(false);
    }
  };

  const submitNewsletter = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNewsletterLoading(true);
    setNewsletterMessage("");
    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "عضویت انجام نشد.");
      setNewsletterMessage("ایمیل شما با موفقیت ثبت شد.");
      setEmail("");
    } catch (error) {
      setNewsletterMessage(error instanceof Error ? error.message : "لطفاً دوباره تلاش کنید.");
    } finally {
      setNewsletterLoading(false);
    }
  };

  const activeLabel = categories.find((category) => category.id === activeCategory)?.label;
  const productHeading = favoritesOnly ? "علاقه‌مندی‌های شما" : query ? `نتایج جستجو برای «${query}»` : activeLabel || "پیشنهادهای ویژه";

  return (
    <div id="top" className="site-shell">
      <div className="announcement">
        <div className="container announcement-inner">
          <div className="announcement-message"><Sparkles size={15} /><span>دنیای تکنولوژی منتظرته!</span><span className="announcement-muted">به جمع خانواده فریمان شاپ خوش اومدی</span><button onClick={() => chooseCategory("all")}>بزن بریم <ArrowLeft size={14} /></button></div>
          <div className="announcement-left"><Truck size={15} /><span>ارسال به سراسر ایران</span><span className="announcement-dot" /> <span>خریدی امن و مطمئن</span></div>
        </div>
      </div>

      <header className="header">
        <div className="container header-main">
          <Brand />
          <form className="search-box" onSubmit={(event) => { event.preventDefault(); scrollToProducts(); }} role="search">
            <Search size={21} strokeWidth={1.8} />
            <input value={query} onChange={(event) => { setVisibleCount(PRODUCTS_PER_PAGE); setQuery(event.target.value); setActiveCategory("all"); setFavoritesOnly(false); }} placeholder="دنبال چی می‌گردی؟" aria-label="جستجو در محصولات" />
            {query ? <button type="button" className="search-clear" onClick={() => { setVisibleCount(PRODUCTS_PER_PAGE); setQuery(""); }} aria-label="پاک کردن جستجو"><X size={16} /></button> : <span className="search-hint">جستجو در فریمان شاپ</span>}
            <button type="submit" className="search-submit" aria-label="جستجو"><ArrowLeft size={18} /></button>
          </form>
          <div className="header-actions">
            <ThemeToggle />
            <button className="tracking-action login-action" onClick={() => { setLoginOpen(true); setLoginError(""); }} aria-label="ورود یا ثبت‌نام"><span className="header-icon"><UserRound size={21} /></span><span><small>حساب کاربری</small><strong>ورود / ثبت‌نام</strong></span></button>
            <button className="tracking-action" onClick={() => { setTrackingOpen(true); setTrackedOrder(null); setTrackingError(""); }}><span className="header-icon"><PackageCheck size={21} /></span><span><small>سفارش دادی؟</small><strong>پیگیری سفارش</strong></span></button>
            <span className="header-divider" />
            <button className="icon-button header-heart" onClick={showFavorites} aria-label="مشاهده علاقه‌مندی‌ها"><Heart size={21} />{favorites.length > 0 && <span className="count-badge">{formatDigits(favorites.length)}</span>}</button>
            <button className="basket-action" onClick={() => setCartOpen(true)} aria-label={`سبد خرید، ${formatDigits(cartCount)} کالا`}><span className="basket-icon"><ShoppingBag size={20} /><span className="basket-count">{formatDigits(cartCount)}</span></span><span><small>سبد خرید</small><strong>{cartCount ? `${formatPrice(cartTotal)} تومان` : "سبد خرید شما"}</strong></span></button>
          </div>
        </div>
        <div className="nav-wrap">
          <div className="container nav-inner">
            <div className="category-nav">
              <button className={`category-trigger ${categoryOpen ? "is-open" : ""}`} onClick={() => setCategoryOpen((open) => !open)} aria-expanded={categoryOpen}><LayoutGrid size={18} /><span>دسته‌بندی کالاها</span><ChevronDown size={15} /></button>
              {categoryOpen && <div className="category-dropdown"><div className="dropdown-title">دنیای فریمان شاپ</div>{categories.map((category) => <button key={category.id} onClick={() => chooseCategory(category.id)}>{category.label}<ChevronLeft size={15} /></button>)}<button className="dropdown-all" onClick={() => chooseCategory("all")}>همه محصولات <ArrowLeft size={15} /></button></div>}
            </div>
            <nav className="nav-links" aria-label="منوی اصلی">
              <button className="nav-active" onClick={() => chooseCategory("all")}><BadgePercent size={17} /> پیشنهادهای ویژه</button>
              <button onClick={() => chooseCategory("all", "popular")}>پرفروش‌ترین‌ها</button>
              <button onClick={() => chooseCategory("all", "newest")}>جدیدترین محصولات</button>
              <a href="#guide">راهنمای خرید</a>
              <a href="#contact">تماس با ما</a>
            </nav>
            <a className="nav-support" href="tel:02191001234"><span><Headphones size={20} /></span><span><small>نیاز به راهنمایی داری؟</small><strong dir="ltr">۰۲۱ - ۹۱۰۰ ۱۲۳۴</strong></span></a>
          </div>
        </div>
      </header>

      <main>
        <div className="container">
          <section className="hero-grid" aria-label="پیشنهادهای فریمان شاپ">
            <div className="hero-main">
              <div className="hero-copy">
                <div className="hero-eyebrow"><span className="glow-dot" /> به دنیای فریمان شاپ خوش اومدی</div>
                <h1>تکنولوژی رو<br /><span>زندگی کن!</span></h1>
                <p>جدیدترین‌های دنیای دیجیتال،<br />برای ساختن لحظه‌های بهتر کنار توئن.</p>
                <button className="hero-button" onClick={() => chooseCategory("all")}>کشف محصولات <ArrowLeft size={19} /></button>
              </div>
              <div className="hero-bottom"><div className="hero-dots"><span className="active" /><span /><span /></div><span>YOUR TECH, YOUR WORLD</span></div>
            </div>
            <div className="hero-promo">
              <div className="promo-copy"><span className="promo-label"><Sparkles size={13} /> انتخاب گیمرها</span><h2>صدای بازی رو<br /><em>متفاوت بشنو</em></h2><p>یه تجربه‌ی تازه از دنیای صدا</p><button onClick={() => chooseCategory("mobile-accessories")}>مشاهده هدست‌ها <ArrowLeft size={16} /></button></div>
              <span className="promo-stamp">SOUND<br /><b>ON.</b></span>
            </div>
          </section>

          <section className="benefits" aria-label="مزایای خرید از فریمان شاپ">
            <div className="benefit"><span className="benefit-icon"><Truck size={23} strokeWidth={1.7} /></span><span><strong>ارسال سریع و مطمئن</strong><small>به تمام نقاط ایران</small></span></div>
            <div className="benefit"><span className="benefit-icon"><BadgeCheck size={23} strokeWidth={1.7} /></span><span><strong>ضمانت اصالت کالا</strong><small>با خیال راحت خرید کن</small></span></div>
            <div className="benefit"><span className="benefit-icon"><RefreshCcw size={22} strokeWidth={1.7} /></span><span><strong>۷ روز ضمانت بازگشت</strong><small>همراه شما پس از خرید</small></span></div>
            <div className="benefit"><span className="benefit-icon"><Headphones size={23} strokeWidth={1.7} /></span><span><strong>پشتیبانی تخصصی</strong><small>همیشه کنار شماییم</small></span></div>
          </section>

          <section className="categories-section" id="categories">
            <div className="section-heading category-heading"><div><div className="section-kicker"><span /> دنیای فریمان شاپ رو کشف کن</div><h2>دسته‌بندی‌های محبوب <span className="heading-spark">✳</span></h2><p>هر چیزی که برای دنیای دیجیتالت نیاز داری</p></div><button className="text-link" onClick={() => chooseCategory("all")}>مشاهده همه محصولات <ArrowLeft size={17} /></button></div>
            <div className="category-grid">{categories.map((category, index) => <button className={`category-card category-${index + 1}`} key={category.id} onClick={() => chooseCategory(category.id)}><span className="category-card-copy"><strong>{category.label}</strong><small>{category.hint}</small><span className="category-arrow"><ArrowUpLeft size={15} /></span></span><img src={category.image} alt="" /></button>)}</div>
          </section>

          <section className="products-section" id="products">
            <div className="section-heading product-heading"><div><div className="section-kicker"><span /> انتخاب‌های دوست‌داشتنی</div><h2>{productHeading} <span className="heading-spark">✳</span></h2><p>{favoritesOnly ? "محصولاتی که برای بعد نگه داشتی" : "بهترین‌ها رو با خیال راحت انتخاب کن"}</p></div><div className="sort-control"><SlidersHorizontal size={17} /><label htmlFor="sort-products">مرتب‌سازی:</label><select id="sort-products" value={sort} onChange={(event) => { setVisibleCount(PRODUCTS_PER_PAGE); setSort(event.target.value as SortMode); }}><option value="featured">پیشنهاد فریمان شاپ</option><option value="popular">محبوب‌ترین</option><option value="newest">جدیدترین</option></select><ChevronDown size={14} /></div></div>
            <div className="product-tabs" aria-label="فیلتر محصولات">{[{ id: "all", label: "همه محصولات" }, ...categories].map((tab) => <button key={tab.id} className={!favoritesOnly && activeCategory === tab.id ? "active" : ""} onClick={() => { setVisibleCount(PRODUCTS_PER_PAGE); setActiveCategory(tab.id); setFavoritesOnly(false); setQuery(""); }}>{tab.label}</button>)}<span className="product-count">{formatDigits(filteredProducts.length)} محصول</span></div>
            {filteredProducts.length > 0 ? <><div className="product-grid">{filteredProducts.slice(0, visibleCount).map((product) => {
              const discount = product.oldPrice > product.price ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100) : 0;
              const isFavorite = favorites.includes(product.id);
              return <article className="product-card" key={product.id}>
                <div className="product-image-area">{product.image === "/images/product-placeholder.svg" ? <span className="illustration-label">تصویر موجود نیست</span> : illustrativeImages.has(product.image) && <span className="illustration-label">تصویر تزئینی</span>}{discount > 0 && <span className="discount-badge">{formatDigits(discount)}٪ تخفیف</span>}<button className={`favorite-button ${isFavorite ? "is-favorite" : ""}`} onClick={() => toggleFavorite(product.id)} aria-label={isFavorite ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"}><Heart size={19} fill={isFavorite ? "currentColor" : "none"} /></button><button className="product-image-button" onClick={() => setSelectedProduct(product)} aria-label={`مشاهده ${product.title}`}><img src={product.image} alt={product.title} onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = "/images/product-placeholder.svg"; }} /></button></div>
                <div className="product-content"><div className="product-meta"><span>{stockLabel(product)}</span>{product.rating && <span className="rating">{formatDigits(product.rating)} <Star size={14} fill="currentColor" /></span>}</div><button className="product-title" onClick={() => setSelectedProduct(product)}>{product.title}</button><div className="product-bottom"><div className="price-block">{discount > 0 && <span className="old-price">{formatPrice(product.oldPrice)}</span>}<strong>{product.availability === "contact" ? "تماس بگیرید" : <>{formatPrice(product.price)} <small>تومان</small></>}</strong></div><button className="add-button" disabled={!isAvailable(product)} onClick={() => addToCart(product)} aria-label={`افزودن ${product.title} به سبد خرید`}><Plus size={20} /></button></div></div>
              </article>;
            })}</div>{visibleCount < filteredProducts.length && <div className="load-more-products"><button type="button" onClick={() => setVisibleCount((count) => count + PRODUCTS_PER_PAGE)}>نمایش محصولات بیشتر <ChevronDown size={17} /></button></div>}</> : <div className="empty-results"><span><Search size={26} /></span><h3>{favoritesOnly ? "هنوز محصولی رو دوست نداشتی!" : "محصولی پیدا نشد"}</h3><p>{favoritesOnly ? "با زدن روی قلب هر محصول، اینجا پیداش می‌کنی." : "عبارت دیگه‌ای رو جستجو کن یا همه محصولات رو ببین."}</p><button onClick={() => chooseCategory("all")}>مشاهده همه محصولات <ArrowLeft size={16} /></button></div>}
          </section>

          <section className="campaign-grid" id="guide">
            <div className="campaign campaign-gaming"><div><span>برای لحظه‌های هیجان‌انگیز</span><h2>ستاپ رویاییت رو<br /><em>بساز!</em></h2><p>وقتشه متفاوت بازی کنی</p><button onClick={() => chooseCategory("computer")}>کشف دنیای گیمینگ <ArrowLeft size={17} /></button></div><span className="campaign-number">01 / GAME ON</span></div>
            <div className="campaign campaign-audio"><div><span>یه همراه برای هر لحظه</span><h2>دنیاتو با صدای<br /><em>بهتر بشنو.</em></h2><p>موسیقی خوب، حال خوب</p><button onClick={() => chooseCategory("mobile-accessories")}>مشاهده محصولات <ArrowLeft size={17} /></button></div><img src="/images/product-headphones.webp" alt="هدفون بی‌سیم" /></div>
          </section>

          <section className="brands-section"><div><span className="section-kicker"><span /> کنار بهترین‌ها</span><h2>برندهای محبوب تو</h2></div><div className="brand-list" aria-label="برندهای محصولات"><span>ASUS</span><span>logitech<span className="brand-g"> G</span></span><span>msi</span><span>SONY</span><span>Lenovo</span><span>LG</span></div></section>

          <section className="newsletter"><div className="newsletter-icon"><Mail size={25} /></div><div className="newsletter-copy"><h2>از دنیای تکنولوژی جا نمون!</h2><p>عضو خبرنامه شو و زودتر از همه باخبر شو.</p></div><form onSubmit={submitNewsletter}><div className="newsletter-field"><input type="email" required placeholder="آدرس ایمیلت رو وارد کن..." aria-label="آدرس ایمیل" value={email} onChange={(event) => setEmail(event.target.value)} /><button type="submit" disabled={newsletterLoading}>{newsletterLoading ? "در حال ثبت..." : "عضویت"} <ArrowLeft size={16} /></button></div>{newsletterMessage && <span className="newsletter-message" role="status">{newsletterMessage}</span>}</form><div className="newsletter-decoration">✳</div></section>
        </div>
      </main>

      <footer id="contact" className="footer"><div className="container"><div className="footer-main"><div className="footer-about"><Brand /><p>فریمان شاپ، جایی برای دوست‌دارهای تکنولوژی. کنار تو هستیم تا بهترین انتخاب رو برای دنیای دیجیتالت داشته باشی.</p><div className="footer-assurance"><ShieldCheck size={19} /> تجربه خرید امن و مطمئن</div></div><div className="footer-column"><h3>دسترسی سریع</h3><button onClick={() => chooseCategory("all")}>همه محصولات</button><button onClick={() => chooseCategory("all", "popular")}>پرفروش‌ترین‌ها</button><button onClick={() => chooseCategory("all", "newest")}>جدیدترین محصولات</button><a href="#categories">دسته‌بندی‌ها</a></div><div className="footer-column"><h3>خدمات مشتریان</h3><button onClick={() => { setTrackingOpen(true); setTrackedOrder(null); setTrackingError(""); }}>پیگیری سفارش</button><button onClick={() => setCartOpen(true)}>سبد خرید</button><button onClick={showFavorites}>علاقه‌مندی‌ها</button><a href="#guide">راهنمای خرید</a></div><div className="footer-contact"><h3>همیشه کنارت هستیم</h3><p>برای انتخاب بهتر، روی کمک ما حساب کن.</p><a href="tel:02191001234"><span><Phone size={19} /></span><div><small>پشتیبانی تلفنی</small><strong dir="ltr">۰۲۱ - ۹۱۰۰ ۱۲۳۴</strong></div></a></div></div><div className="footer-bottom"><span>© تمامی حقوق این وب‌سایت برای فریمان شاپ محفوظ است.</span><span>ساخته شده برای عاشقان تکنولوژی <span className="purple-heart">♥</span></span></div></div></footer>

      {toast && <div className="toast" role="status"><CheckCircle2 size={19} />{toast}</div>}

      {cartOpen && <div className="overlay" onMouseDown={closeCart}><aside className="cart-drawer" role="dialog" aria-modal="true" aria-label="سبد خرید" onMouseDown={(event) => event.stopPropagation()}><div className="drawer-header"><div><span className="drawer-icon"><ShoppingBag size={20} /></span><div><h2>{completedOrder ? "سفارش شما" : checkout ? "تکمیل سفارش" : "سبد خرید شما"}</h2><p>{completedOrder ? "با تشکر از انتخاب شما" : checkout ? "فقط یک قدم تا ثبت سفارش" : `${formatDigits(cartCount)} کالا در سبد خرید`}</p></div></div><button className="close-button" onClick={closeCart} aria-label="بستن"><X size={20} /></button></div>
        {completedOrder ? <div className="drawer-success"><span><CheckCircle2 size={38} /></span><h3>سفارش شما ثبت شد!</h3><p>درخواست شما با موفقیت ثبت شد. کد زیر را برای پیگیری نگه دارید.</p><div className="order-code" dir="ltr">{completedOrder}</div><p className="success-note">برای هماهنگی ادامه سفارش با شما تماس گرفته می‌شود.</p><button className="primary-wide" onClick={closeCart}>بازگشت به فروشگاه <ArrowLeft size={17} /></button></div> : checkout ? <form className="checkout-form" onSubmit={submitOrder}><button type="button" className="back-link" onClick={() => setCheckout(false)}> <ChevronLeft size={16} /> بازگشت به سبد خرید</button><div className="checkout-summary"><span>مبلغ سفارش</span><strong>{formatPrice(cartTotal)} <small>تومان</small></strong></div><label>نام و نام خانوادگی<input required value={customerName} onChange={(event) => setCustomerName(event.target.value)} placeholder="نام تحویل‌گیرنده" /></label><label>شماره موبایل<input required inputMode="tel" value={customerPhone} onChange={(event) => setCustomerPhone(event.target.value)} placeholder="۰۹۱۲ ۱۲۳ ۴۵۶۷" /></label><label>آدرس کامل<textarea required rows={4} value={customerAddress} onChange={(event) => setCustomerAddress(event.target.value)} placeholder="استان، شهر، خیابان و پلاک" /></label><div className="checkout-note"><CreditCard size={18} /><span>پس از ثبت درخواست، برای هماهنگی پرداخت و ارسال با شما تماس گرفته می‌شود.</span></div>{orderError && <p className="form-error" role="alert">{orderError}</p>}<button className="primary-wide" type="submit" disabled={ordering}>{ordering ? "در حال ثبت سفارش..." : "ثبت درخواست سفارش"} <ArrowLeft size={17} /></button></form> : cartItems.length ? <><div className="drawer-items">{cartItems.map((product) => <div className="drawer-item" key={product.id}><img src={product.image} alt="" onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = "/images/product-placeholder.svg"; }} /><div className="drawer-item-info"><strong>{product.title}</strong><span>{formatPrice(product.price)} تومان</span><div className="quantity-control"><button onClick={() => changeQuantity(product.id, 1)} aria-label="افزایش تعداد"><Plus size={14} /></button><b>{formatDigits(cart[product.id])}</b><button onClick={() => changeQuantity(product.id, -1)} aria-label="کاهش تعداد">{cart[product.id] === 1 ? <Trash2 size={14} /> : <Minus size={14} />}</button></div></div><button className="item-remove" onClick={() => setCart((current) => { const next = { ...current }; delete next[product.id]; return next; })} aria-label="حذف محصول"><X size={16} /></button></div>)}</div><div className="drawer-footer"><div><span>جمع سبد خرید</span><strong>{formatPrice(cartTotal)} <small>تومان</small></strong></div><p>هزینه ارسال هنگام هماهنگی سفارش اعلام می‌شود.</p><button className="primary-wide" onClick={() => setCheckout(true)}>ادامه و ثبت سفارش <ArrowLeft size={17} /></button></div></> : <div className="drawer-empty"><span><ShoppingBag size={35} /></span><h3>سبد خریدت هنوز خالیه!</h3><p>وقتشه یه گشتی توی دنیای تکنولوژی بزنی.</p><button className="primary-wide" onClick={() => { closeCart(); chooseCategory("all"); }}>بریم سراغ محصولات <ArrowLeft size={17} /></button></div>}</aside></div>}

      {selectedProduct && <div className="overlay modal-overlay" onMouseDown={() => setSelectedProduct(null)}><div className="modal product-modal" role="dialog" aria-modal="true" aria-label={selectedProduct.title} onMouseDown={(event) => event.stopPropagation()}><button className="close-button modal-close" onClick={() => setSelectedProduct(null)} aria-label="بستن"><X size={20} /></button><div className="modal-product-image"><img src={selectedProduct.image} alt={selectedProduct.title} onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = "/images/product-placeholder.svg"; }} />{selectedProduct.image === "/images/product-placeholder.svg" ? <span className="illustration-label">تصویر موجود نیست</span> : illustrativeImages.has(selectedProduct.image) && <span className="illustration-label">تصویر تزئینی، ساخته‌شده با هوش مصنوعی</span>}</div><div className="modal-product-copy"><span className="modal-category">{selectedProduct.categoryLabel}</span><h2>{selectedProduct.title}</h2>{selectedProduct.rating && <div className="modal-rating"><Star size={16} fill="currentColor" /> {formatDigits(selectedProduct.rating)} <span>({formatDigits(selectedProduct.reviews)} نظر)</span></div>}<p>{selectedProduct.description}</p><div className="modal-assurances"><span>{stockLabel(selectedProduct)}</span></div><div className="modal-price">{selectedProduct.oldPrice > selectedProduct.price && <span>{formatPrice(selectedProduct.oldPrice)}</span>}<strong>{selectedProduct.availability === "contact" ? "تماس بگیرید" : <>{formatPrice(selectedProduct.price)} <small>تومان</small></>}</strong></div><button className="primary-wide" disabled={!isAvailable(selectedProduct)} onClick={() => { addToCart(selectedProduct); setSelectedProduct(null); }}>{isAvailable(selectedProduct) ? "افزودن به سبد خرید" : stockLabel(selectedProduct)} <ShoppingBag size={18} /></button></div></div></div>}

      {loginOpen && <div className="overlay modal-overlay" onMouseDown={() => setLoginOpen(false)}><div className="modal tracking-modal" role="dialog" aria-modal="true" aria-labelledby="login-title" onMouseDown={(event) => event.stopPropagation()}><button className="close-button modal-close" onClick={() => setLoginOpen(false)} aria-label="بستن"><X size={20} /></button><span className="tracking-modal-icon"><UserRound size={25} /></span><h2 id="login-title">ورود / ثبت‌نام</h2><p>برای ورود یا ساخت حساب، شماره موبایل خودت رو وارد کن.</p><form onSubmit={submitLogin}><label>شماره موبایل<input required autoFocus dir="ltr" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="0912 123 4567" value={loginPhone} onChange={(event) => { setLoginPhone(event.target.value); setLoginError(""); }} /></label>{loginError && <p className="form-error" role="alert">{loginError}</p>}<button type="submit" className="primary-wide" disabled={loginLoading}>{loginLoading ? "در حال بررسی..." : "دریافت کد تأیید"} <ArrowLeft size={17} /></button></form><div className="tracking-help"><ShieldCheck size={15} /> ورود پیامکی پس از اتصال پنل فعال می‌شود.</div></div></div>}

      {loginOpen && <div className="overlay modal-overlay" onMouseDown={() => setLoginOpen(false)}><div className="modal tracking-modal" role="dialog" aria-modal="true" aria-labelledby="login-title" onMouseDown={(event) => event.stopPropagation()}><button className="close-button modal-close" onClick={() => setLoginOpen(false)} aria-label="بستن"><X size={20} /></button><span className="tracking-modal-icon"><UserRound size={25} /></span><h2 id="login-title">ورود / ثبت‌نام</h2><p>برای ورود یا ساخت حساب، شماره موبایل خودت رو وارد کن.</p><form onSubmit={submitLogin}><label>شماره موبایل<input required autoFocus dir="ltr" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="0912 123 4567" value={loginPhone} onChange={(event) => { setLoginPhone(event.target.value); setLoginError(""); }} /></label>{loginError && <p className="form-error" role="alert">{loginError}</p>}<button type="submit" className="primary-wide" disabled={loginLoading}>{loginLoading ? "در حال بررسی..." : "دریافت کد تأیید"} <ArrowLeft size={17} /></button></form><div className="tracking-help"><ShieldCheck size={15} /> ورود پیامکی پس از اتصال پنل فعال می‌شود.</div></div></div>}

      {trackingOpen && <div className="overlay modal-overlay" onMouseDown={() => setTrackingOpen(false)}><div className="modal tracking-modal" role="dialog" aria-modal="true" aria-label="پیگیری سفارش" onMouseDown={(event) => event.stopPropagation()}><button className="close-button modal-close" onClick={() => setTrackingOpen(false)} aria-label="بستن"><X size={20} /></button><span className="tracking-modal-icon"><PackageCheck size={25} /></span><h2>پیگیری سفارش</h2><p>کد سفارش و شماره موبایلی که با آن خرید کردی رو وارد کن.</p><form onSubmit={submitTracking}><label>کد سفارش<input required dir="ltr" placeholder="TZ-XXXXXXXX" value={trackingCode} onChange={(event) => setTrackingCode(event.target.value)} /></label><label>شماره موبایل<input required inputMode="tel" placeholder="۰۹۱۲ ۱۲۳ ۴۵۶۷" value={trackingPhone} onChange={(event) => setTrackingPhone(event.target.value)} /></label>{trackingError && <p className="form-error" role="alert">{trackingError}</p>}{trackedOrder && <div className="tracking-result"><div><Check size={16} /> سفارش پیدا شد</div><p>وضعیت: <strong>{trackedOrder.status}</strong></p><p>مبلغ: <strong>{formatPrice(trackedOrder.total)} تومان</strong></p><p>کد سفارش: <strong dir="ltr">{trackedOrder.orderNumber}</strong></p></div>}<button type="submit" className="primary-wide" disabled={tracking}>{tracking ? "در حال جستجو..." : "پیگیری سفارش"} <ArrowLeft size={17} /></button></form><div className="tracking-help"><Clock3 size={15} /> کد سفارش پس از ثبت خرید به شما نمایش داده می‌شود.</div></div></div>}
    </div>
  );
}
