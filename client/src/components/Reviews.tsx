import { Star, ArrowUpRight } from "lucide-react";
import { REVIEWS, SHOP } from "../config";

/** Four real Google reviews (exact words, first names), chosen by Soham. */
export default function Reviews() {
  return (
    <section id="reviews" className="scroll-mt-16 bg-soft">
      <div className="section">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="reveal">
            <p className="eyebrow">Google reviews</p>
            <h2 className="h2 mt-4">What customers say</h2>
          </div>
          <a href={SHOP.mapsUrl} target="_blank" rel="noopener noreferrer"
            className="reveal glass inline-flex items-center gap-3 rounded-full py-2 pl-3 pr-4 text-[15px] shadow-sm transition hover:-translate-y-px">
            <span className="flex">{[0, 1, 2, 3, 4].map((i) => <Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" />)}</span>
            <span><b>{SHOP.googleRating}</b> on Google · {SHOP.googleReviews} reviews</span>
            <ArrowUpRight className="h-4 w-4 text-mute" />
          </a>
        </div>

        <ul className="no-scrollbar -mx-5 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-5 px-5 pb-4 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:gap-5">
          {REVIEWS.map((r, i) => (
            <li key={r.name} className="reveal w-[85%] shrink-0 snap-start sm:w-auto" style={{ ["--d" as string]: `${Math.min(i, 2) * 50}ms` }}>
              <figure className="card card-lift relative flex h-full flex-col p-6 sm:p-8">
                <span aria-hidden className="pointer-events-none absolute right-6 top-2 font-display text-[88px] font-extrabold leading-none text-brand/10">“</span>
                <span className="flex" role="img" aria-label="5 out of 5 stars">{[0, 1, 2, 3, 4].map((k) => <Star key={k} className="h-4 w-4 fill-amber-400 text-amber-400" />)}</span>
                <blockquote className="mt-4 flex-1 text-[17px] leading-relaxed text-ink/85">{r.text}</blockquote>
                <figcaption className="mt-6 flex items-center gap-3">
                  <span aria-hidden className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-brand to-sky-400 font-display font-bold text-white">{r.name[0]}</span>
                  <span className="leading-tight">
                    <span className="block font-semibold">{r.name}</span>
                    <span className="block text-sm text-mute">{r.about} · Google review</span>
                  </span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
