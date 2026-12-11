import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { GALLERY, PHOTO_PX, type GalleryItem } from "../config";
import Tilt from "./Tilt";

const inr = (n: number) => n.toLocaleString("en-IN");
const price = (i: GalleryItem) => (i.priceFrom != null ? `from ₹${inr(i.priceFrom)}` : "Price on WhatsApp");
const alt = (i: GalleryItem) => `${i.title}, 3D printed by Buildit3D in Thane`;
// every photo has 300 px and 600 px copies next to it; the browser picks the sharpest one it needs
const srcSet = (src: string) => {
  const base = src.replace(/\.webp$/, "");
  const big = PHOTO_PX[base.split("/").pop()!] ?? 900;
  return `${base}-300.webp 300w, ${base}-600.webp 600w, ${src} ${big}w`;
};
const FILTERS: ("All" | GalleryItem["tag"])[] = ["All", "Gift", "College project", "Useful part"];
const LABEL: Record<string, string> = { All: "All", Gift: "Gifts", "College project": "College projects", "Useful part": "Useful parts" };

/**
 * Size of the first ("featured") card so the grid always ends on a full row, whatever the filter.
 * 2 columns (tablet): wide card when the rest is an even number.
 * 4 columns (laptop): 2x2, wide or 3-wide so (rest + featured cells) is a multiple of 4.
 */
function featuredClasses(n: number) {
  const sm = (n - 1) % 2 === 0 ? "sm:col-span-2" : "";
  // cells the featured card must take on a 4-column grid: n%4 = 1 -> 4 (2x2), 3 -> 2, 2 -> 3, 0 -> 1
  const byRest: Record<number, string> = { 1: "lg:col-span-2 lg:row-span-2", 3: "lg:col-span-2", 2: "lg:col-span-3", 0: "" };
  return { cls: `${sm} ${byRest[n % 4]}`, big: n % 4 === 1 };
}

export default function Gallery() {
  const [f, setF] = useState<(typeof FILTERS)[number]>("All");
  const items = GALLERY.filter((i) => f === "All" || i.tag === f);
  const feat = featuredClasses(items.length);

  return (
    <section id="gallery" className="scroll-mt-16 bg-soft">
      <div className="section">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="reveal">
            <p className="eyebrow">Our prints</p>
            <h2 className="h2 mt-4">Things we have made</h2>
            <p className="lede mt-3">Real prints from our shop. Your idea can be next.</p>
          </div>
          <div className="reveal flex flex-wrap gap-2" role="tablist" aria-label="Filter prints">
            {FILTERS.map((x) => (
              <button key={x} role="tab" aria-selected={f === x} onClick={() => setF(x)}
                className={`chip ${f === x ? "border-ink bg-ink text-white shadow-[0_8px_20px_-10px_rgba(10,10,10,.6)]" : "border-line bg-white text-ink hover:border-ink/30"}`}>
                {LABEL[x]}
              </button>
            ))}
          </div>
        </div>

        {/* key={f}: the grid fades in again on every filter change */}
        <div key={f} className="mt-10 grid grid-cols-1 gap-3 motion-safe:animate-[fade-up_.35s_ease-out] sm:grid-cols-2 sm:gap-5 lg:grid-cols-4 lg:[grid-auto-flow:dense]">
          {items.map((item, i) => {
            const featured = i === 0;
            return (
              <Tilt key={item.title} className={`h-full rounded-3xl ${featured ? feat.cls : ""}`}>
                <figure className={`card card-lift group flex h-full overflow-hidden ${featured ? "flex-col" : "flex-row items-center gap-4 p-3 sm:flex-col sm:items-stretch sm:gap-0 sm:p-0"}`}>
                  <div className={`relative overflow-hidden bg-soft ${featured
                    ? `aspect-square sm:aspect-[4/3] ${feat.big ? "lg:aspect-auto lg:min-h-0 lg:flex-1" : "lg:aspect-[2/1]"}`
                    : "aspect-square w-24 shrink-0 rounded-2xl sm:w-full sm:rounded-none"}`}>
                    {item.image && (
                      <img src={item.image} srcSet={srcSet(item.image)} sizes={featured ? "(min-width:1024px) 560px, (min-width:640px) 90vw, 100vw" : "(min-width:1024px) 280px, (min-width:640px) 45vw, 96px"} alt={alt(item)} loading="lazy" decoding="async" width={1200} height={1200}
                        style={item.focus ? { objectPosition: item.focus } : undefined}
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]" />
                    )}
                    <span className="absolute left-3 top-3 hidden rounded-full bg-white/85 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-brand-strong shadow-sm backdrop-blur sm:inline-block">
                      {item.tag}
                    </span>
                  </div>
                  <figcaption className={`min-w-0 ${featured ? "p-5 sm:p-6" : "py-1 pr-2 sm:p-5"}`}>
                    <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-brand-strong sm:hidden">{item.tag}</span>
                    <p className={`font-display font-bold leading-snug tracking-tight ${featured ? "text-xl sm:text-2xl" : "text-[17px]"}`}>{item.title}</p>
                    <p className="mt-1 text-[15px] leading-relaxed text-mute">{item.caption}</p>
                    <p className="mt-2 text-[15px] font-semibold text-ink sm:mt-3">{price(item)}</p>
                  </figcaption>
                </figure>
              </Tilt>
            );
          })}
        </div>
        <p className="mt-6 text-sm text-mute">Prices depend on size, colour and quantity. We confirm the exact price on WhatsApp before printing.</p>
      </div>
    </section>
  );
}

/** Phones and tablets: a short swipeable strip of real work right under the hero. */
export function WorkStrip() {
  const pick = ["Ganesha bust", "Hotel floor-plan model", "Drone casing", "Cactus planter", "Robot car body", "Number plates"];
  const items = pick.map((t) => GALLERY.find((g) => g.title === t)!).filter(Boolean);
  return (
    <section className="relative lg:hidden" aria-label="Some of our prints">
      <div className="flex items-baseline justify-between px-5 sm:px-8">
        <p className="font-display text-lg font-bold tracking-tight">Real prints from our shop</p>
        <a href="#gallery" className="inline-flex items-center gap-1 text-[15px] font-semibold text-brand-strong">
          See all {GALLERY.length} <ArrowRight className="h-4 w-4" />
        </a>
      </div>
      <ul className="no-scrollbar mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5 pb-2 sm:scroll-px-8 sm:px-8">
        {items.map((item) => (
          <li key={item.title} className="w-[42%] shrink-0 snap-start sm:w-[30%]">
            <a href="#gallery" className="card group block overflow-hidden rounded-2xl active:scale-[0.98] transition-transform">
              <div className="relative aspect-[4/5] overflow-hidden bg-soft">
                <img src={item.image!} srcSet={srcSet(item.image!)} sizes="(min-width:640px) 30vw, 42vw" alt={alt(item)} loading="lazy" decoding="async" width={1200} height={1200} style={item.focus ? { objectPosition: item.focus } : undefined} className="absolute inset-0 h-full w-full object-cover" />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/75 via-ink/30 to-transparent p-3 pt-10">
                  <p className="text-[15px] font-semibold leading-tight text-white">{item.title}</p>
                </div>
              </div>
            </a>
          </li>
        ))}
        <li className="w-[42%] shrink-0 snap-start sm:w-[30%]">
          <a href="#gallery" className="card flex aspect-[4/5] flex-col items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-brand-soft to-white text-center font-semibold text-brand">
            <ArrowRight className="h-6 w-6" />
            See all {GALLERY.length} prints
          </a>
        </li>
      </ul>
    </section>
  );
}
