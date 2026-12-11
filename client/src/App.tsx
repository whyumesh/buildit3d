import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { MessageCircle, Phone, Star, ArrowDown, ArrowUpRight, MapPin, Mail, Store, ShieldCheck, Clock, Instagram } from "lucide-react";
import { SHOP, telLink, waLink } from "./config";
import Studio, { type Path } from "./components/Studio";
import Gallery, { WorkStrip } from "./components/Gallery";
import HowItWorks from "./components/HowItWorks";
import Faq from "./components/Faq";
import Marquee from "./components/Marquee";
import WhatWePrint from "./components/WhatWePrint";
import Reviews from "./components/Reviews";
import PrintAnimation from "./components/PrintAnimation";

const Hero3D = lazy(() => import("./components/Hero3D"));

const HELLO = "Hi Buildit3D, I want to get something 3D printed.";

/**
 * Fade sections in as they arrive. They start while still well below the screen (30% of a screen early), so
 * nothing is caught half-faded; anything already on screen at load or after a jump to a #link shows at once.
 */
function useReveal() {
  useEffect(() => {
    const showInView = () =>
      document.querySelectorAll(".reveal:not(.in)").forEach((el) => {
        if (el.getBoundingClientRect().top < window.innerHeight * 1.1) el.classList.add("instant", "in");
      });
    showInView();
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && (e.target.classList.add("in"), io.unobserve(e.target))),
      { rootMargin: "0px 0px 30% 0px", threshold: 0 },
    );
    document.querySelectorAll(".reveal:not(.in)").forEach((el) => io.observe(el));
    window.addEventListener("load", showInView);
    window.addEventListener("hashchange", showInView);
    return () => { io.disconnect(); window.removeEventListener("load", showInView); window.removeEventListener("hashchange", showInView); };
  });
}

/** Looping CSS animations inside [data-anim] blocks pause while that block is off screen. */
function usePauseOffscreen() {
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.target.toggleAttribute("data-visible", e.isIntersecting)));
    document.querySelectorAll("[data-anim]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

/**
 * When to load the 3D printer. Laptops: once the page has loaded and the browser is idle.
 * Phones: on the first scroll or touch, or after a few quiet seconds, so the first screen stays fast.
 */
function useStart3D() {
  const [go, setGo] = useState(false);
  useEffect(() => {
    let done = false;
    const start = () => { if (!done) { done = true; setGo(true); cleanup(); } };
    const touch = window.matchMedia("(pointer: coarse)").matches;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    const idle = (fn: () => void, t: number) => {
      const w = window as Window & { requestIdleCallback?: (f: () => void, o: { timeout: number }) => number };
      if (w.requestIdleCallback) w.requestIdleCallback(fn, { timeout: t });
      else setTimeout(fn, t);
    };
    const evs = ["scroll", "pointerdown", "touchstart", "keydown"] as const;
    const onEv = () => start();
    const cleanup = () => evs.forEach((e) => window.removeEventListener(e, onEv));
    evs.forEach((e) => window.addEventListener(e, onEv, { passive: true, once: true }));
    // phones: only after the visitor scrolls or touches (keeps the first screen fast); laptops: when idle
    const later = () => { if (!saveData && !touch) idle(start, 1500); };
    if (document.readyState === "complete") later();
    else window.addEventListener("load", later, { once: true });
    return cleanup;
  }, []);
  return go;
}

/** The floating WhatsApp button steps aside when a "Send on WhatsApp" button would sit under it. */
function useFloatAway() {
  const [away, setAway] = useState(false);
  useEffect(() => {
    let timer = 0;
    const check = () => {
      timer = 0;
      const zoneTop = window.innerHeight - 96;
      const hit = [...document.querySelectorAll("[data-wa-avoid]")].some((el) => {
        const r = el.getBoundingClientRect();
        return r.bottom > zoneTop && r.top < window.innerHeight && r.right > window.innerWidth - 96;
      });
      setAway(hit);
    };
    // light throttle (at most every 80 ms) that doesn't depend on animation frames
    const onScroll = () => { if (!timer) timer = window.setTimeout(check, 80); };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    const mo = new MutationObserver(onScroll);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); mo.disconnect(); };
  }, []);
  return away;
}

export default function App() {
  const [path, setPath] = useState<Path>("file");
  const start3D = useStart3D();
  const [ready3D, setReady3D] = useState(false);
  const floatAway = useFloatAway();
  const headerRef = useRef<HTMLElement>(null);
  useReveal();
  usePauseOffscreen();

  // header gains a soft shadow once the page scrolls
  useEffect(() => {
    const on = () => headerRef.current?.toggleAttribute("data-scrolled", window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  const go = (p: Path) => {
    setPath(p);
    document.getElementById("studio")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      <a href="#studio" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-ink focus:px-3 focus:py-2 focus:text-white">
        Skip to the price check
      </a>

      <header ref={headerRef} className="group/h fixed inset-x-0 top-0 z-30 border-b border-transparent bg-white/70 backdrop-blur-xl backdrop-saturate-150 transition-[box-shadow,border-color] duration-300 data-[scrolled]:border-line/70 data-[scrolled]:shadow-[0_10px_30px_-20px_rgba(6,58,94,.35)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3 sm:px-8">
          <a href="#top" className="flex items-center gap-2 rounded-lg" aria-label="Buildit3D home">
            <img src="/logo-icon.png" alt="Buildit3D" width={27} height={36} className="h-9 w-auto" />
            <Wordmark className="text-xl" />
          </a>
          <nav className="flex items-center gap-1 text-[15px] text-mute">
            <a href="#gallery" className="hidden rounded-full px-3 py-2 transition-colors hover:text-ink md:inline">Our prints</a>
            <a href="#services" className="hidden rounded-full px-3 py-2 transition-colors hover:text-ink lg:inline">What we print</a>
            <a href="#how" className="hidden rounded-full px-3 py-2 transition-colors hover:text-ink md:inline">How it works</a>
            <a href="#faq" className="hidden rounded-full px-3 py-2 transition-colors hover:text-ink md:inline">Questions</a>
            <a href={telLink} className="ml-2 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-line bg-white/80 px-4 py-2 text-ink transition hover:border-ink/30 active:scale-[0.97]" aria-label={`Call ${SHOP.phoneDisplay}`}>
              <Phone className="h-4 w-4" /> <span className="hidden sm:inline">{SHOP.phoneDisplay}</span>
            </a>
          </nav>
        </div>
      </header>

      <main id="top">
        {/* ---------- Hero ---------- */}
        <section data-anim className="relative overflow-hidden pt-20">
          {/* layered light: soft blue wash, dot grid fading out, two slow glows (glows only animate on larger screens) */}
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_80%_at_80%_0%,#dceffd_0%,rgba(231,244,253,.6)_35%,#fff_70%)]" />
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle,rgba(19,153,236,0.14)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent_75%)]" />
          <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 h-[560px] w-[560px] rounded-full bg-brand/20 blur-[120px] md:animate-[float_16s_ease-in-out_infinite]" />
          <div aria-hidden className="pointer-events-none absolute -left-32 top-1/3 h-[380px] w-[380px] rounded-full bg-sky-300/25 blur-[110px] md:animate-[float_20s_ease-in-out_infinite_reverse]" />

          <div className="relative mx-auto grid max-w-6xl items-center gap-2 px-5 pt-8 sm:px-8 lg:grid-cols-[1.02fr_1fr] lg:pt-14">
            <div className="lg:pb-12">
              <p className="eyebrow"><MapPin className="h-3.5 w-3.5" /> {SHOP.area} · Thane</p>
              {/* visible from the first frame; only a short slide, so speed scores and screenshots never catch it blank */}
              <h1 className="mt-5 font-display font-extrabold text-ink [font-size:clamp(2.6rem,1.6rem+4.6vw,4.9rem)] [letter-spacing:-0.045em] [line-height:0.98] motion-safe:animate-[lift-in_.7s_cubic-bezier(.2,.7,.2,1)_both]">
                <span className="block">Custom 3D</span>
                <span className="block">printing in</span>
                <span className="block bg-gradient-to-r from-brand via-sky-400 to-brand bg-[length:200%_auto] bg-clip-text pb-1 text-transparent md:motion-safe:animate-[shine_7s_linear_infinite]">Thane West</span>
              </h1>
              <p className="lede mt-6 max-w-xl">
                Gifts, college projects and useful parts. Drop your 3D file to see it and get a rough price, or send us a photo of your idea.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <button onClick={() => go("file")} className="btn-brand">I have a 3D file <ArrowDown className="h-4 w-4" /></button>
                <button onClick={() => go("photo")} className="btn-ghost">I have a photo or idea</button>
              </div>
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2.5 text-[15px] text-ink/75">
                <li><a href={SHOP.mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 transition-colors hover:text-ink"><Star className="h-4 w-4 fill-amber-400 text-amber-400" /><b>{SHOP.googleRating}</b> on Google · {SHOP.googleReviews} reviews</a></li>
                <li className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-brand" />A person checks every job</li>
                <li className="inline-flex items-center gap-1.5"><Store className="h-4 w-4 text-brand" />Pick up in Thane West</li>
              </ul>
            </div>

            {/* the printer: a light 2D print animation holds the place until the 3D scene is ready, then cross-fades */}
            <div className="relative -mx-5 h-[340px] sm:mx-0 sm:h-[460px] lg:h-[580px]">
              <div aria-hidden className="pointer-events-none absolute inset-x-[12%] bottom-[8%] h-[30%] rounded-[50%] bg-brand/15 blur-3xl" />
              <div className={`absolute inset-0 flex items-center justify-center transition-opacity duration-700 ${ready3D ? "opacity-0" : "opacity-100"}`}>
                <PrintAnimation className="h-[72%] w-[72%]" />
              </div>
              {start3D && (
                <Suspense fallback={null}>
                  <Hero3D className="absolute inset-0" onReady={() => setReady3D(true)} />
                </Suspense>
              )}
            </div>
          </div>

          {/* phones and tablets: real work straight away */}
          <div className="relative pb-2 pt-4 lg:hidden"><WorkStrip /></div>
          <div className="hidden md:block"><Marquee /></div>

          {/* ---------- Upload / enquiry ---------- */}
          <div className="relative mx-auto max-w-6xl px-3 pb-20 pt-10 sm:px-8 sm:pb-28 sm:pt-16">
            <Studio path={path} setPath={setPath} />
          </div>
        </section>

        <Gallery />
        <WhatWePrint />
        <Reviews />
        <HowItWorks />
        <Faq />

        {/* ---------- Finale ---------- */}
        <section data-anim className="px-3 py-20 sm:px-8 sm:py-28">
          <div className="reveal relative mx-auto max-w-6xl overflow-hidden rounded-[32px] bg-gradient-to-br from-brand via-[#0f8ad8] to-brand-deep px-6 py-16 text-center text-white sm:px-12 sm:py-24 [box-shadow:0_40px_100px_-40px_rgba(19,153,236,.8)]">
            <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle,rgba(255,255,255,0.18)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(70%_70%_at_50%_40%,black,transparent)]" />
            <div aria-hidden className="pointer-events-none absolute -top-24 left-1/2 h-64 w-[70%] -translate-x-1/2 rounded-full bg-white/25 blur-3xl md:motion-safe:animate-[glow_6s_ease-in-out_infinite]" />
            <img src="/logo-icon.png" alt="" aria-hidden width={27} height={36} loading="lazy" className="relative mx-auto h-12 w-auto brightness-0 invert" />
            <h2 className="relative mx-auto mt-6 max-w-3xl font-display font-extrabold [font-size:clamp(2.2rem,1.4rem+3.6vw,4.2rem)] [letter-spacing:-0.04em] [line-height:1.02]">
              Have something in mind? <span className="text-white/80">Let’s print it.</span>
            </h2>
            <div className="relative mt-10 flex flex-wrap justify-center gap-3">
              <button onClick={() => go("file")} className="btn bg-white text-brand-ink shadow-[0_12px_30px_-12px_rgba(6,34,58,.6)] hover:bg-white/95 focus-visible:ring-white/50">Check my 3D file</button>
              <a href={waLink(HELLO)} data-wa-avoid className="btn-wa" target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4" /> WhatsApp {SHOP.phoneDisplay}</a>
            </div>
          </div>
        </section>
      </main>

      {/* ---------- Footer ---------- */}
      <footer className="border-t border-line bg-soft">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 pb-28 pt-14 text-[15px] text-mute sm:grid-cols-2 sm:px-8 sm:pb-14 lg:grid-cols-[1.3fr_1fr_1fr]">
          <div>
            <p className="flex items-center gap-2">
              <img src="/logo-icon.png" alt="Buildit3D" width={24} height={32} loading="lazy" className="h-8 w-auto" />
              <Wordmark className="text-lg text-ink" strong />
            </p>
            <p className="mt-4 max-w-sm leading-relaxed">Custom 3D printing in {SHOP.area}: gifts, college projects and useful parts.</p>
          </div>
          <address className="space-y-3 not-italic">
            <p className="flex gap-2.5"><MapPin className="mt-1 h-4 w-4 shrink-0 text-brand" /><span>{SHOP.addressLine}</span></p>
            <p className="flex gap-2.5"><Clock className="mt-1 h-4 w-4 shrink-0 text-brand" /><span>{SHOP.hoursText}</span></p>
          </address>
          <ul className="space-y-3">
            <li><a href={telLink} className="inline-flex items-center gap-2.5 transition-colors hover:text-ink"><Phone className="h-4 w-4 text-brand" />{SHOP.phoneDisplay}</a></li>
            <li><a href={waLink(HELLO)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2.5 transition-colors hover:text-ink"><MessageCircle className="h-4 w-4 text-brand" />WhatsApp</a></li>
            <li><a href={`mailto:${SHOP.email}`} className="inline-flex items-center gap-2.5 break-all transition-colors hover:text-ink"><Mail className="h-4 w-4 shrink-0 text-brand" />{SHOP.email}</a></li>
            <li><a href={SHOP.instagram} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2.5 transition-colors hover:text-ink"><Instagram className="h-4 w-4 text-brand" />Instagram {SHOP.instagramHandle}</a></li>
            <li><a href={SHOP.mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2.5 transition-colors hover:text-ink"><MapPin className="h-4 w-4 text-brand" />Find us on Google Maps <ArrowUpRight className="h-3.5 w-3.5" /></a></li>
          </ul>
        </div>
      </footer>

      {/* floating WhatsApp: steps aside when a Send button is underneath */}
      <a
        href={waLink(HELLO)} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp"
        aria-hidden={floatAway || undefined} tabIndex={floatAway ? -1 : undefined}
        className={`fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-wa text-white shadow-[0_10px_30px_-6px_rgba(31,168,85,0.55)] ring-4 ring-white/70 transition-[transform,opacity] duration-300 hover:scale-105 hover:bg-wa-dark active:scale-95 ${floatAway ? "pointer-events-none translate-y-24 opacity-0" : ""}`}
      >
        <MessageCircle className="h-6 w-6" />
      </a>
    </>
  );
}

/** "BUILDIT3D" in the logo's style: bold black with "3D" in brand blue. The logo image carries the name for screen readers. */
function Wordmark({ className = "", strong = false }: { className?: string; strong?: boolean }) {
  return (
    <span aria-hidden className={`font-display font-extrabold uppercase tracking-tight ${className}`}>
      Buildit<span className={strong ? "text-brand-strong" : "text-brand"}>3D</span>
    </span>
  );
}
