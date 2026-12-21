/* ==========================================================================
   WORK — Tucked (Shaun's own product) leads, then real Dribbble shot
   thumbnails as rounded tiles with captions. Load More reveals 6 at a time.
   The shot list lives in src/content/profile.ts.
   ========================================================================== */

import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import TuckedFeature from "@/components/TuckedFeature";
import { useReveal } from "@/hooks/useReveal";
import { useMounted } from "@/hooks/useMounted";
import { ARCHIVE_HEADING, DRIBBBLE_SHOTS, PROFILES, WORK_HEADING } from "@/content/profile";

const BATCH = 6;

const dribbble = PROFILES.find((p) => p.label === "Dribbble")!;
const behance = PROFILES.find((p) => p.label === "Behance")!;

export default function WorkSection() {
  const ref = useReveal<HTMLElement>(0.04, 60);
  const mounted = useMounted();
  const [visible, setVisible] = useState(BATCH);
  const [latestStart, setLatestStart] = useState<number | null>(null);

  const handleLoadMore = () => {
    setLatestStart(visible);
    setVisible((v) => Math.min(v + BATCH, DRIBBBLE_SHOTS.length));
  };

  const shown = DRIBBBLE_SHOTS.slice(0, visible);
  const remaining = DRIBBBLE_SHOTS.length - visible;

  return (
    <section id="work" ref={ref} className="pf-section" style={{ borderBottom: "1px solid var(--pf-line)" }}>
      <div className="container">
        <div className="pf-section-head fade-up">
          <h2 className="pf-h2">{WORK_HEADING}</h2>
        </div>

        <TuckedFeature />

        <div className="pf-work-sub fade-up">
          <h3 className="pf-h3">{ARCHIVE_HEADING}</h3>
          <span className="pf-meta pf-num">
            {shown.length} of {DRIBBBLE_SHOTS.length} shots
          </span>
        </div>

        <div className="pf-work-grid">
          {shown.map((shot, i) => {
            // First batch reveals with the section; later batches animate in as they're added.
            const cls = latestStart !== null && i >= latestStart ? "shot-new" : i < BATCH ? "fade-up" : "";
            return (
              <a key={shot.url} href={shot.url} target="_blank" rel="noopener noreferrer" className={`pf-shot ${cls}`}>
                <div className="pf-shot-media">
                  {/* src is attached after mount; see useMounted. */}
                  <img src={mounted ? shot.img : undefined} alt="" width={400} height={300} loading="lazy" decoding="async" />
                  <noscript>
                    <img src={shot.img} alt="" width={400} height={300} loading="lazy" />
                  </noscript>
                </div>
                <div className="pf-shot-caption">
                  <span>{shot.title}</span>
                  <ArrowUpRight size={16} strokeWidth={1.75} aria-hidden="true" />
                </div>
              </a>
            );
          })}
        </div>

        <div className="pf-work-foot">
          {remaining > 0 ? (
            <button type="button" onClick={handleLoadMore} className="pf-btn">
              Load More ({remaining} remaining)
            </button>
          ) : (
            <span className="pf-meta">That's the full archive.</span>
          )}
          <div className="pf-work-foot-links">
            <a href={dribbble.href} target="_blank" rel="me noopener noreferrer" className="pf-btn-ghost">
              Dribbble <ArrowUpRight size={16} strokeWidth={1.75} aria-hidden="true" />
            </a>
            <a href={behance.href} target="_blank" rel="me noopener noreferrer" className="pf-btn-ghost">
              Behance <ArrowUpRight size={16} strokeWidth={1.75} aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
