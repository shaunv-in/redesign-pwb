/* ==========================================================================
   SERVICES — hairline 2x2 grid of tiles (distinct from Work's media tiles).
   The list lives in src/content/profile.ts; only the icon mapping is here.
   ========================================================================== */

import { Code, Megaphone, Palette, PenTool } from "lucide-react";
import { useReveal } from "@/hooks/useReveal";
import { SERVICES, SERVICES_HEADING, type ServiceIcon } from "@/content/profile";

const icons: Record<ServiceIcon, typeof PenTool> = {
  pen: PenTool,
  palette: Palette,
  megaphone: Megaphone,
  code: Code,
};

export default function ServicesSection() {
  const ref = useReveal<HTMLElement>();

  return (
    <section
      id="services"
      ref={ref}
      className="pf-section"
      style={{ background: "var(--pf-paper-alt)", borderBottom: "1px solid var(--pf-line)" }}
    >
      <div className="container">
        <div className="pf-section-head fade-up">
          <h2 className="pf-h2">{SERVICES_HEADING}</h2>
        </div>

        <div className="pf-services-grid fade-up">
          {SERVICES.map(({ icon, title, desc, tags }) => {
            const Icon = icons[icon];
            return (
              <div key={title} className="pf-service">
                <span className="pf-service-icon" aria-hidden="true">
                  <Icon size={20} strokeWidth={1.75} />
                </span>
                <h3>{title}</h3>
                <p>{desc}</p>
                <div className="pf-tags">
                  {tags.map((tag) => (
                    <span key={tag} className="pf-chip">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
}
