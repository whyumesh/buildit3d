import { useState } from "react";
import { Plus } from "lucide-react";
import { FAQ } from "../content";

/** Smooth open/close. Answers stay in the HTML (search engines and the FAQ data read them). */
export default function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="scroll-mt-16 bg-soft">
      <div className="section max-w-3xl">
        <div className="reveal">
          <p className="eyebrow">Good to know</p>
          <h2 className="h2 mt-4">Questions</h2>
        </div>
        <div className="card reveal mt-10 divide-y divide-line">
          {FAQ.map((f, i) => {
            const isOpen = open === i;
            // closed answers can't take keyboard focus (inert); React 18 has no type for it yet
            const inert = (isOpen ? {} : { inert: "" }) as Record<string, string>;
            return (
              <div key={f.q}>
                <h3>
                  <button
                    type="button"
                    id={`faq-q-${i}`}
                    aria-expanded={isOpen}
                    aria-controls={`faq-a-${i}`}
                    onClick={() => setOpen(isOpen ? null : i)}
                    className="flex min-h-[56px] w-full items-center justify-between gap-4 px-6 py-5 text-left text-[17px] font-semibold transition-colors hover:text-brand sm:px-7"
                  >
                    {f.q}
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-all duration-300 ${isOpen ? "rotate-45 border-brand bg-brand text-white" : "border-line text-brand"}`}>
                      <Plus className="h-4 w-4" />
                    </span>
                  </button>
                </h3>
                <div
                  id={`faq-a-${i}`}
                  role="region"
                  aria-labelledby={`faq-q-${i}`}
                  className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
                >
                  <div className="overflow-hidden" {...inert}>
                    <p className="px-6 pb-6 text-base leading-relaxed text-mute sm:px-7">{f.a}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
