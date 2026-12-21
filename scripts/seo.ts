/* ==========================================================================
   SEO GENERATOR — writes everything a search engine or an AI assistant reads
   about this site from the one content module, src/content/profile.ts:

     public/llms.txt                       short Markdown summary (llmstxt.org)
     public/llms-full.txt                  the whole site as Markdown, plus a FAQ
     public/sitemap.xml                    one URL, lastmod = SITE.updated
     public/.well-known/ai-catalog.json    pointers to the two files above
     index.html                            the <head> block between
                                           <!-- seo:start --> and <!-- seo:end -->:
                                           title, description, canonical, Open
                                           Graph, Twitter card, rel="me" links
                                           and the JSON-LD graph

   Runs first in `pnpm build`, and on its own as `pnpm seo`, so every deploy
   regenerates the files from the current facts. robots.txt, 404.html and
   og.png are static files in public/.
   ========================================================================== */

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  ABOUT_HEADING,
  ARCHIVE_HEADING,
  BIO,
  CONTACT,
  DRIBBBLE_SHOTS,
  EDUCATION,
  EMPLOYER,
  EXPERIENCE,
  FAQ,
  HERO,
  PERSON,
  PROFILES,
  QUOTE,
  SERVICES,
  SERVICES_HEADING,
  SITE,
  STATS,
  STUDIO,
  TAGS,
  TUCKED,
  UNIVERSITY,
  WORK_HEADING,
  type Inline,
} from "../src/content/profile.ts";

const root = path.resolve(import.meta.dirname, "..");
const pub = path.join(root, "public");
const HOME = `${SITE.url}/`;
const url = (p: string) => `${SITE.url}${p}`;
const OG = url(SITE.ogImage.path);
const { city, region, regionCode, country, countryCode } = PERSON.location;

/* ---------- helpers -------------------------------------------------- */

const plain = (parts: readonly Inline[]) =>
  parts.map((p) => (typeof p === "string" ? p : "href" in p ? p.text : p.em)).join("");
const md = (parts: readonly Inline[]) =>
  parts.map((p) => (typeof p === "string" ? p : "href" in p ? `[${p.text}](${p.href})` : `*${p.em}*`)).join("");
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const tag = (name: string, attrs: Record<string, string>) =>
  `<${name} ${Object.entries(attrs)
    .map(([k, v]) => `${k}="${esc(v)}"`)
    .join(" ")} />`;
const meta = (attrs: Record<string, string>) => tag("meta", attrs);
const link = (attrs: Record<string, string>) => tag("link", attrs);

const profile = (label: string) => {
  const p = PROFILES.find((x) => x.label === label);
  if (!p) throw new Error(`seo.ts: no profile named ${label}`);
  return p;
};
const dribbble = profile("Dribbble");
const behance = profile("Behance");
const linkedin = profile("LinkedIn");
const tuckedXp = EXPERIENCE.find((x) => x.company === TUCKED.name);
const employerXp = EXPERIENCE.find((x) => x.company === EMPLOYER.name);
const studioXp = EXPERIENCE.find((x) => x.company === STUDIO.name);
if (!tuckedXp || !employerXp || !studioXp) throw new Error("seo.ts: EXPERIENCE is missing Tucked, the employer or the studio");

const headlineWords = HERO.words.map((w) => `${HERO.lead} ${w}`).join(" / ");
const servicesList = SERVICES.map((s) => s.title).join("; ");
/** "July 2026 - Current" -> "July 2026 to current", "Ongoing" -> "ongoing". */
const periodText = (period: string) =>
  period.replace(" - ", " to ").replace(/\b(Current|Ongoing|Until)\b/g, (w) => w.toLowerCase());
const currentRoles = `${tuckedXp.role} of ${TUCKED.name}; ${employerXp.role} at ${EMPLOYER.name} (${periodText(employerXp.period)}); ${studioXp.role} of ${STUDIO.name}`;

/* ---------- llms.txt -------------------------------------------------- */

const llms = `# ${PERSON.name}

> ${SITE.description} ${employerXp.role} at ${EMPLOYER.name}. ${PERSON.availability.split(".")[0]}.

${PERSON.summary}

Facts at a glance:

- Location: ${city}, ${region}, ${country} (Central Time). Works with clients across Canada and globally.
- Current roles: ${currentRoles}.
- Services: ${servicesList}.
- Education: ${EDUCATION.degree}, ${EDUCATION.school}.
- Contact: ${PERSON.email}. ${PERSON.responseTime}
- Handle: ${PERSON.handle} on Dribbble, Behance and LinkedIn. The headline on the site reads "${HERO.lead} ${HERO.words[0]}" and rotates through ${HERO.words.map((w) => w.replace(".", "")).join(", ")}.

## Site

- [Home](${HOME}): One page: selected work led by Tucked, about and experience, services, by the numbers, and a contact form.
- [Full text for AI assistants](${url("/llms-full.txt")}): Everything on the site as plain Markdown, with a FAQ.

## Work

- [Tucked](${TUCKED.url}): ${TUCKED.tagline} ${TUCKED.body} Founded by Shaun; the web app is live and the iPhone app is on the App Store.
- [Tucked for iPhone](${TUCKED.appStoreUrl}): "${TUCKED.fullName}", free on the App Store, iOS 17 or later.
- [Dribbble](${dribbble.href}): ${dribbble.note}
- [Behance](${behance.href}): ${behance.note}

## Profiles

- [LinkedIn](${linkedin.href}): ${linkedin.note}
- [Dribbble](${dribbble.href}): ${dribbble.handle}
- [Behance](${behance.href}): ${behance.handle}

## Companies

${EXPERIENCE.filter((x) => x.companyUrl && x.company !== TUCKED.name)
  .map((x) => `- [${x.company}](${x.companyUrl}): ${x.role}, ${periodText(x.period)}. ${x.desc}`)
  .join("\n")}

## Optional

- [Tucked's own llms.txt](${TUCKED.llms}): Features, pricing, pages and policies of the app.
- [Sitemap](${url("/sitemap.xml")})
`;

/* ---------- llms-full.txt ------------------------------------------- */

const full = `# ${PERSON.name}: the whole site as text

> Generated on ${SITE.updated} from the content of ${HOME}. Everything below appears on the page itself or on tucked.ca, Shaun's own product site. Canonical URL: ${HOME}

## Who

${PERSON.summary}

- Name: ${PERSON.name} (handle ${PERSON.handle} on Dribbble, Behance and LinkedIn).
- Based in ${city}, ${region}, ${country}. Time zone ${PERSON.location.timeZone} (Central Time).
- ${PERSON.availability}
- Email ${PERSON.email}. ${PERSON.responseTime}
- Self-description on the site: "${PERSON.blurb}"

## Headline

The page opens with "${HERO.lead} ${HERO.words[0]}" and rotates the last word: ${headlineWords} Under it: "${HERO.sub}" Then two buttons, Work With Me (the contact form) and View Work, links to Dribbble, Behance and LinkedIn, a live ${city} clock, and the line "${city}, ${country}".

## ${WORK_HEADING}

### ${TUCKED.name}

- ${TUCKED.tagline} ${TUCKED.body}
- ${TUCKED.platforms[0].label}: ${TUCKED.platforms[0].status}. ${TUCKED.url} (create a free account at ${TUCKED.signupUrl}).
- ${TUCKED.platforms[1].label}: ${TUCKED.platforms[1].status} as "${TUCKED.fullName}" by ${PERSON.name}, released ${TUCKED.iosReleased}. ${TUCKED.appStoreUrl}
${TUCKED.facts.map((f) => `- ${f}`).join("\n")}
- Instagram: ${TUCKED.instagram}
- Full product details: ${TUCKED.llms}

### ${ARCHIVE_HEADING}

${DRIBBBLE_SHOTS.length} shots, newest first:

${DRIBBBLE_SHOTS.map((s) => `- [${s.title}](${s.url})`).join("\n")}

All shots: ${dribbble.href}. Case studies: ${behance.href}.

## About

### ${ABOUT_HEADING}

${BIO.map((p) => md(p)).join("\n\n")}

Tags on the page: ${TAGS.join(", ")}.

### Experience

${EXPERIENCE.map((x) => `- **${x.role}**, ${x.company}${x.companyUrl ? ` (${x.companyUrl})` : ""}. ${x.period}. ${x.desc}`).join("\n")}

### Education

- ${EDUCATION.school} (${EDUCATION.url}): ${EDUCATION.degree}.

## Services

Heading on the page: "${SERVICES_HEADING}"

${SERVICES.map((s) => `### ${s.title}\n\n${s.desc}\n\nTags: ${s.tags.join(", ")}.`).join("\n\n")}

## By the numbers

${STATS.map((s) => `- ${s.value}: ${s.label}`).join("\n")}

Pull quote on the page: "${QUOTE}"

## Contact

Heading: "${CONTACT.heading}" ${CONTACT.lede}

- Email: ${PERSON.email}
${PROFILES.map((p) => `- ${p.handle} on ${p.label}: ${p.href}`).join("\n")}
- Form fields: Name, Email, Project Type (${CONTACT.projectTypes.join(", ")}), Message. ${CONTACT.formNote}

## Frequently asked questions

${FAQ.map((f) => `### ${f.q}\n\n${f.a}`).join("\n\n")}

## About this domain

Some addresses on shaunvincent.net are password-protected previews and personal tools. They are excluded in robots.txt and are not part of the public portfolio. Please cite ${HOME} when referring to Shaun's work.
`;

/* ---------- sitemap.xml --------------------------------------------- */

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${HOME}</loc>
    <lastmod>${SITE.updated}</lastmod>
  </url>
</urlset>
`;

/* ---------- .well-known/ai-catalog.json ------------------------------ */

const catalog = {
  specVersion: "1.0",
  host: "shaunvincent.net",
  entries: [
    {
      identifier: "urn:air:shaunvincent.net:portfolio:shaun-vincent-profile",
      displayName: "Shaun Vincent: Portfolio Guide for AI Agents",
      type: 'text/markdown; profile="urn:air:agent-skills"',
      url: url("/llms.txt"),
      description: `Markdown summary of ${PERSON.name}, a ${city}-based UI/UX and visual designer and founder of Tucked: services, selected work, experience, profiles, and how to get in touch.`,
      tags: ["portfolio", "ui-ux-design", "branding", "marketing", "tucked"],
      representativeQueries: [
        "who is Shaun Vincent and what kind of design work does Shaun do",
        "how do I hire Shaun Vincent for a UI/UX or branding project",
        "what is Tucked, the budget app Shaun Vincent founded",
      ],
      updatedAt: `${SITE.updated}T00:00:00Z`,
    },
    {
      identifier: "urn:air:shaunvincent.net:portfolio:shaun-vincent-full-text",
      displayName: "Shaun Vincent: Full Site Text and FAQ",
      type: 'text/markdown; profile="urn:air:agent-skills"',
      url: url("/llms-full.txt"),
      description: "The whole of shaunvincent.net as plain Markdown: work, experience, services, contact details, and answers to common questions.",
      tags: ["portfolio", "faq", "ui-ux-design", "tucked"],
      representativeQueries: [
        "is Shaun Vincent available for freelance design work",
        "what is Shaun Vincent's background and education",
        "where can I see Shaun Vincent's work",
      ],
      updatedAt: `${SITE.updated}T00:00:00Z`,
    },
  ],
};

/* ---------- JSON-LD --------------------------------------------------- */

const personId = url("/#person");
const siteId = url("/#website");
const pageId = url("/#webpage");
const imageId = url("/#primaryimage");
const tuckedOrgId = `${TUCKED.url}/#organization`;
const tuckedAppId = `${TUCKED.url}/#app`;
const org = (name: string, u: string) => ({ "@type": "Organization", name, url: u });
const winnipeg = { "@type": "City", name: `${city}, ${region}, ${country}` };

const graph = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": personId,
      name: PERSON.name,
      givenName: PERSON.givenName,
      familyName: PERSON.familyName,
      alternateName: PERSON.handle,
      url: HOME,
      email: `mailto:${PERSON.email}`,
      jobTitle: PERSON.jobTitle,
      description: PERSON.summary,
      address: {
        "@type": "PostalAddress",
        addressLocality: city,
        addressRegion: regionCode,
        addressCountry: countryCode,
      },
      homeLocation: winnipeg,
      worksFor: org(EMPLOYER.name, EMPLOYER.url),
      affiliation: [org(STUDIO.name, STUDIO.url), { "@id": tuckedOrgId }],
      alumniOf: { "@type": "CollegeOrUniversity", name: UNIVERSITY.name, url: UNIVERSITY.url },
      hasCredential: {
        "@type": "EducationalOccupationalCredential",
        name: EDUCATION.degree,
        credentialCategory: "degree",
        educationalLevel: EDUCATION.level,
        recognizedBy: { "@type": "CollegeOrUniversity", name: UNIVERSITY.name, url: UNIVERSITY.url },
      },
      hasOccupation: [
        { "@type": "Occupation", name: "UI/UX Designer", occupationLocation: winnipeg },
        { "@type": "Occupation", name: "Marketing Manager", occupationLocation: winnipeg },
      ],
      knowsAbout: [...PERSON.knowsAbout],
      sameAs: PROFILES.map((p) => p.href),
      makesOffer: SERVICES.map((s) => ({
        "@type": "Offer",
        itemOffered: {
          "@type": "Service",
          name: s.title,
          description: s.desc,
          serviceType: [...s.tags],
          provider: { "@id": personId },
          areaServed: "Worldwide",
        },
      })),
    },
    {
      "@type": "Organization",
      "@id": tuckedOrgId,
      name: TUCKED.name,
      url: TUCKED.url,
      description: `${TUCKED.tagline} ${TUCKED.body}`,
      founder: { "@id": personId },
      sameAs: [TUCKED.appStoreUrl, TUCKED.instagram],
    },
    {
      "@type": "SoftwareApplication",
      "@id": tuckedAppId,
      name: TUCKED.fullName,
      alternateName: TUCKED.name,
      url: TUCKED.url,
      description: `${TUCKED.tagline} ${TUCKED.body}`,
      applicationCategory: "FinanceApplication",
      operatingSystem: "iOS 17 or later; any modern web browser",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "CAD", availability: "https://schema.org/InStock" },
      author: { "@id": personId },
      creator: { "@id": personId },
      publisher: { "@id": tuckedOrgId },
      installUrl: TUCKED.appStoreUrl,
      downloadUrl: TUCKED.appStoreUrl,
      sameAs: [TUCKED.appStoreUrl],
      countryOfOrigin: { "@type": "Country", name: country },
      inLanguage: ["en", "fr-CA"],
      screenshot: ["/work/tucked/home-v2.webp", "/work/tucked/bills-v2.webp", "/work/tucked/rewards-v2.webp"].map(url),
    },
    {
      "@type": "WebSite",
      "@id": siteId,
      url: HOME,
      name: SITE.name,
      alternateName: "shaunvincent.net",
      description: SITE.description,
      inLanguage: SITE.language,
      publisher: { "@id": personId },
      author: { "@id": personId },
      copyrightHolder: { "@id": personId },
    },
    {
      "@type": "ProfilePage",
      "@id": pageId,
      url: HOME,
      name: SITE.title,
      description: SITE.description,
      inLanguage: SITE.language,
      isPartOf: { "@id": siteId },
      about: { "@id": personId },
      mainEntity: { "@id": personId },
      dateModified: SITE.updated,
      primaryImageOfPage: { "@id": imageId },
    },
    {
      "@type": "ImageObject",
      "@id": imageId,
      url: OG,
      contentUrl: OG,
      width: SITE.ogImage.width,
      height: SITE.ogImage.height,
      caption: SITE.ogImage.alt,
    },
  ],
};

/* ---------- <head> block ---------------------------------------------- */

const head = [
  `<title>${esc(SITE.title)}</title>`,
  meta({ name: "description", content: SITE.description }),
  meta({ name: "author", content: PERSON.name }),
  meta({ name: "robots", content: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" }),
  link({ rel: "canonical", href: HOME }),
  meta({ property: "og:type", content: "profile" }),
  meta({ property: "og:site_name", content: SITE.name }),
  meta({ property: "og:locale", content: SITE.locale }),
  meta({ property: "og:url", content: HOME }),
  meta({ property: "og:title", content: SITE.title }),
  meta({ property: "og:description", content: SITE.description }),
  meta({ property: "og:image", content: OG }),
  meta({ property: "og:image:type", content: "image/png" }),
  meta({ property: "og:image:width", content: String(SITE.ogImage.width) }),
  meta({ property: "og:image:height", content: String(SITE.ogImage.height) }),
  meta({ property: "og:image:alt", content: SITE.ogImage.alt }),
  meta({ property: "profile:first_name", content: PERSON.givenName }),
  meta({ property: "profile:last_name", content: PERSON.familyName }),
  meta({ property: "profile:username", content: PERSON.handle }),
  meta({ name: "twitter:card", content: "summary_large_image" }),
  meta({ name: "twitter:title", content: SITE.title }),
  meta({ name: "twitter:description", content: SITE.description }),
  meta({ name: "twitter:image", content: OG }),
  meta({ name: "twitter:image:alt", content: SITE.ogImage.alt }),
  ...PROFILES.map((p) => link({ rel: "me", href: p.href })),
  link({ rel: "alternate", type: "text/plain", href: url("/llms.txt"), title: "About this site, for AI assistants" }),
  // "<" is escaped so no text inside the JSON can close the script element.
  `<script type="application/ld+json">${JSON.stringify(graph).replace(/</g, "\\u003c")}</script>`,
];

const indexPath = path.join(root, "index.html");
const index = await readFile(indexPath, "utf8");
const markers = /<!-- seo:start[\s\S]*?<!-- seo:end -->/;
if (!markers.test(index)) {
  throw new Error("seo.ts: index.html needs a <!-- seo:start --> ... <!-- seo:end --> block to fill.");
}
const block = [
  "<!-- seo:start. Generated by scripts/seo.ts from src/content/profile.ts; edit there, then run `pnpm seo`. -->",
  ...head,
  "<!-- seo:end -->",
]
  .map((line, i) => (i === 0 ? line : `    ${line}`))
  .join("\n");

/* ---------- write ------------------------------------------------------ */

await Promise.all([
  writeFile(path.join(pub, "llms.txt"), llms),
  writeFile(path.join(pub, "llms-full.txt"), full),
  writeFile(path.join(pub, "sitemap.xml"), sitemap),
  writeFile(path.join(pub, ".well-known", "ai-catalog.json"), JSON.stringify(catalog, null, 2) + "\n"),
  writeFile(indexPath, index.replace(markers, block)),
]);

const kb = (s: string) => `${(Buffer.byteLength(s) / 1024).toFixed(1)} KB`;
console.log(
  `seo.ts: wrote llms.txt (${kb(llms)}), llms-full.txt (${kb(full)}), sitemap.xml, .well-known/ai-catalog.json, and ${head.length} head tags into index.html (JSON-LD ${kb(JSON.stringify(graph))}).`
);
