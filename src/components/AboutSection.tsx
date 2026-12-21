/* ==========================================================================
   ABOUT — two-column: bio + experience timeline. No headshot.
   Every word comes from src/content/profile.ts, which also feeds the
   llms.txt files and the structured data, so the two can't disagree.
   ========================================================================== */

import { ArrowUpRight } from "lucide-react";
import { useReveal } from "@/hooks/useReveal";
import { ABOUT_HEADING, BIO, EDUCATION, EXPERIENCE, TAGS, type Inline } from "@/content/profile";

/** Renders a bio paragraph: plain strings, links, and emphasis. */
function Rich({ parts }: { parts: readonly Inline[] }) {
  return (
    <>
      {parts.map((part, i) => {
        if (typeof part === "string") return part;
        if ("href" in part) {
          return (
            <a key={i} href={part.href} target="_blank" rel="noopener noreferrer" className="pf-link">
              {part.text}
            </a>
          );
        }
        return <em key={i}>{part.em}</em>;
      })}
    </>
  );
}

export default function AboutSection() {
  const ref = useReveal<HTMLElement>();

  return (
    <section id="about" ref={ref} className="pf-section" style={{ borderBottom: "1px solid var(--pf-line)" }}>
      <div className="container">
        <div className="pf-about-grid">
          {/* Left: Bio */}
          <div>
            <h2 className="pf-h2 fade-up" style={{ marginBottom: "2.25rem" }}>
              {ABOUT_HEADING}
            </h2>

            <div className="pf-about-copy fade-up">
              {BIO.map((paragraph, i) => (
                <p key={i}>
                  <Rich parts={paragraph} />
                </p>
              ))}
            </div>

            <div className="pf-tags fade-up">
              {TAGS.map((tag) => (
                <span key={tag} className="pf-chip">
                  {tag}
                </span>
              ))}
            </div>
          </div>

          {/* Right: Experience */}
          <div>
            <span className="pf-subhead fade-up">Experience</span>
            <ul className="pf-xp">
              {EXPERIENCE.map((exp) => (
                <li key={exp.role + exp.company} className={`fade-up${exp.highlight ? " is-highlight" : ""}`}>
                  <h3>{exp.role}</h3>
                  <span className="pf-xp-period">{exp.period}</span>
                  {exp.companyUrl ? (
                    <a href={exp.companyUrl} target="_blank" rel="noopener noreferrer" className="pf-xp-company">
                      {exp.company}
                      <ArrowUpRight size={14} strokeWidth={1.75} aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="pf-xp-company">{exp.company}</span>
                  )}
                  <p>{exp.desc}</p>
                </li>
              ))}
            </ul>

            <div className="pf-edu fade-up">
              <span className="pf-subhead">Education</span>
              <a href={EDUCATION.url} target="_blank" rel="noopener noreferrer" className="pf-link">
                {EDUCATION.school}
              </a>
              <p>{EDUCATION.degree}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
