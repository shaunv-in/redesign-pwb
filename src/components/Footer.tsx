/* ==========================================================================
   FOOTER — brand + tagline, site nav, and connect links in three columns,
   with a bottom bar for copyright and a back-to-top affordance.
   Links and the blurb come from src/content/profile.ts.
   ========================================================================== */

import { ArrowRight, ArrowUp, ArrowUpRight } from "lucide-react";
import { navLinks } from "@/components/Navbar";
import { PERSON, PROFILES, STUDIO, TUCKED } from "@/content/profile";

const connectLinks = [
  { label: TUCKED.name, href: TUCKED.url, me: false },
  ...PROFILES.map(({ label, href }) => ({ label, href, me: true })),
  { label: STUDIO.name, href: STUDIO.url, me: false },
];

function FooterLink({ label, href, me = false }: { label: string; href: string; me?: boolean }) {
  const external = href.startsWith("http");
  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? (me ? "me noopener noreferrer" : "noopener noreferrer") : undefined}
      className="pf-footer-link"
    >
      {label}
      {external && <ArrowUpRight size={14} strokeWidth={1.75} aria-hidden="true" />}
    </a>
  );
}

export default function Footer() {
  const year = new Date().getFullYear();

  const backToTop = () => {
    document.getElementById("hero")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <footer className="pf-footer">
      <div className="container">
        <div className="pf-footer-grid">
          <div>
            <a href="#hero" className="pf-wordmark" style={{ color: "#F4F4F1", textDecoration: "none" }}>
              {PERSON.name}
            </a>
            <p className="pf-footer-blurb">{PERSON.blurb}</p>
            <a href={`mailto:${PERSON.email}`} className="pf-footer-hello">
              {PERSON.email} <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
            </a>
          </div>

          <div>
            <span className="pf-footer-label">Navigate</span>
            <div className="pf-footer-links">
              {navLinks.map((link) => (
                <FooterLink key={link.label} {...link} />
              ))}
            </div>
          </div>

          <div>
            <span className="pf-footer-label">Connect</span>
            <div className="pf-footer-links">
              {connectLinks.map((link) => (
                <FooterLink key={link.label} {...link} />
              ))}
            </div>
          </div>
        </div>

        <div className="pf-footer-bar">
          <span>© {year} {PERSON.name}</span>
          <button type="button" onClick={backToTop} className="pf-footer-top">
            Back to top <ArrowUp size={14} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>
    </footer>
  );
}
