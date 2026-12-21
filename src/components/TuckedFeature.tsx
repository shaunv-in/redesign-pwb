/* ==========================================================================
   TUCKED FEATURE — lead project in Work. Shaun's own product, shown in its
   own dark world with real app screens (public/work/tucked, from tucked.ca).
   Copy and status come from src/content/profile.ts and follow tucked.ca:
   the web app is live, and the iPhone app is on the App Store (the pill
   links to the listing).
   ========================================================================== */

import { ArrowUpRight, Globe, Smartphone } from "lucide-react";
import { useMounted } from "@/hooks/useMounted";
import { TUCKED } from "@/content/profile";

// The ?v= tag is the cache key. /work is cached for 30 days, so bump it whenever an image changes.
const screens = [
  { src: "/work/tucked/bills-v2.webp?v=2", alt: "Tucked bills screen with upcoming bills and paydays" },
  { src: "/work/tucked/home-v2.webp?v=2", alt: "Tucked home screen showing money left this month" },
  { src: "/work/tucked/rewards-v2.webp?v=2", alt: "Tucked rewards screen with budgeting streaks and badges" },
];

export default function TuckedFeature() {
  const mounted = useMounted();
  return (
    <article className="pf-feature fade-up" aria-labelledby="tucked-title">
      <div className="pf-feature-copy">
        <div className="pf-feature-brand">
          <img src={mounted ? "/work/tucked/tucked-logo-on-dark.svg" : undefined} alt={TUCKED.name} width={91} height={30} />
        </div>

        <h3 id="tucked-title" className="pf-feature-title">
          {TUCKED.titleLead}
          <em>{TUCKED.titleEm}</em>
        </h3>

        <p className="pf-feature-body">{TUCKED.body}</p>

        <ul className="pf-feature-status">
          {TUCKED.platforms.map((p) => {
            const Icon = p.icon === "globe" ? Globe : Smartphone;
            return (
              <li key={p.label}>
                <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
                {p.label}
                {"href" in p ? (
                  <a href={p.href} target="_blank" rel="noopener noreferrer" className="pf-status-pill is-live">
                    {p.status}
                  </a>
                ) : (
                  <span className="pf-status-pill is-live">{p.status}</span>
                )}
              </li>
            );
          })}
        </ul>

        <div className="pf-feature-ctas">
          <a href={TUCKED.url} target="_blank" rel="noopener noreferrer" className="pf-btn">
            Visit tucked.ca <ArrowUpRight size={16} strokeWidth={2} aria-hidden="true" />
          </a>
          <a href={TUCKED.signupUrl} target="_blank" rel="noopener noreferrer" className="pf-btn-ghost">
            Try It Free
          </a>
        </div>
      </div>

      <div className="pf-feature-stage">
        {screens.map((s, i) => (
          <div key={s.src} className={`pf-phone pf-phone-${i}`}>
            {/* src is attached after mount; see useMounted. */}
            <img
              src={mounted ? s.src : undefined}
              srcSet={mounted ? `${s.src.replace(".webp", "-480.webp")} 480w, ${s.src} 780w` : undefined}
              sizes="(min-width: 960px) 300px, 50vw"
              alt={s.alt}
              width={780}
              height={1562}
              loading="lazy"
              decoding="async"
            />
            <noscript>
              <img src={s.src} alt={s.alt} width={780} height={1562} loading="lazy" />
            </noscript>
          </div>
        ))}
      </div>
    </article>
  );
}
