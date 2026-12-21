/* ==========================================================================
   HERO — full-height, text-led. A live Winnipeg clock stands in for the
   generic "available for work" pill, and the headline uses a rotating word
   + a hand-drawn underline. One orchestrated entrance on load (CSS only,
   content visible by default). Copy comes from src/content/profile.ts.
   ========================================================================== */

import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import WordRotator from "@/components/WordRotator";
import { HERO, PERSON, PROFILES } from "@/content/profile";

function useWinnipegClock() {
  const [time, setTime] = useState("");

  useEffect(() => {
    const format = () =>
      new Intl.DateTimeFormat("en-CA", {
        hour: "numeric",
        minute: "2-digit",
        timeZone: PERSON.location.timeZone,
      }).format(new Date());
    setTime(format());
    const id = setInterval(() => setTime(format()), 30_000);
    return () => clearInterval(id);
  }, []);

  return time;
}

// One stable array for the rotator's lifetime (its interval effect keys on it).
const WORDS = [...HERO.words];

export default function HeroSection() {
  const time = useWinnipegClock();

  return (
    <section id="hero" className="pf-hero">
      <div className="container pf-hero-in">
        <div className="pf-hero-status pf-mono">
          {/* Fixed-width slot (the clock uses a monospace stack, so `ch` is exact) reserves
              space for the longest realistic time string up front, so the clock populating
              after mount never shifts the layout below it. */}
          <span>
            <span style={{ display: "inline-block", minWidth: "10ch" }}>{time}</span> in {PERSON.location.city}
          </span>
        </div>

        <h1 className="pf-hero-title">
          {HERO.lead}{" "}
          <WordRotator words={WORDS} className="pf-serif" interval={2200} />
        </h1>

        <div className="pf-hero-row">
          <p className="pf-hero-sub">{HERO.sub}</p>
          <div className="pf-hero-ctas">
            <a href="#contact" className="pf-btn">
              Work With Me
            </a>
            <a href="#work" className="pf-btn-ghost">
              View Work
            </a>
          </div>
        </div>

        <div className="pf-hero-meta">
          <div className="pf-social">
            {/* rel="me" marks these as Shaun's own profiles (identity consolidation). */}
            {PROFILES.map((s) => (
              <a key={s.label} href={s.href} target="_blank" rel="me noopener noreferrer">
                {s.label}
                <ArrowUpRight size={14} strokeWidth={1.75} aria-hidden="true" />
              </a>
            ))}
          </div>
          <span className="pf-hero-place">
            {PERSON.location.city}, {PERSON.location.country}
          </span>
        </div>
      </div>
    </section>
  );
}
