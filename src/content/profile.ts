/* ==========================================================================
   PROFILE — the one place the facts about Shaun live.

   The page components render from these exports, and `pnpm seo`
   (scripts/seo.ts, which also runs at the start of `pnpm build`) writes
   public/llms.txt, public/llms-full.txt, public/sitemap.xml, the
   .well-known/ai-catalog.json entries, and the <head> block in index.html
   (title, description, Open Graph, JSON-LD) from the same data. Edit a fact
   here, bump `updated`, build, and the page, the search snippets and the AI
   files all change together.

   Keep this file free of React and browser APIs: the generator runs it in
   plain Node.
   ========================================================================== */

export const SITE = {
  url: "https://shaunvincent.net",
  name: "Shaun Vincent",
  /** Browser tab and search result title. Keep under 60 characters. */
  title: "Shaun Vincent | UI/UX & Visual Designer in Winnipeg",
  /** Search result snippet. Keep under 160 characters. */
  description:
    "UI/UX and visual designer in Winnipeg, Canada, with 5+ years across product design, branding, and marketing. Founder of Tucked, the free, private budget app.",
  language: "en-CA",
  locale: "en_CA",
  /** The day a fact below last changed (ISO date). Feeds the sitemap and the JSON-LD dateModified. */
  updated: "2026-12-20",
  ogImage: {
    path: "/og.png",
    width: 1200,
    height: 630,
    alt: "Design that performs. Shaun Vincent, UI/UX and visual designer in Winnipeg, founder of Tucked.",
  },
} as const;

export const PERSON = {
  name: "Shaun Vincent",
  givenName: "Shaun",
  familyName: "Vincent",
  /** The handle on Dribbble, Behance and LinkedIn. */
  handle: "shaunvnzt",
  email: "shaun@shaunvincent.net",
  jobTitle: "UI/UX & Visual Designer",
  location: {
    city: "Winnipeg",
    region: "Manitoba",
    regionCode: "MB",
    country: "Canada",
    countryCode: "CA",
    timeZone: "America/Winnipeg",
  },
  /** One paragraph, third person, for structured data and the AI files. */
  summary:
    "Shaun Vincent is a UI/UX and visual designer and marketing creative based in Winnipeg, Manitoba, Canada, with 5+ years across product design, branding, marketing, and sales. Shaun is Marketing Manager at Paragon Living, co-owner of Side Lane Studio, and the founder of Tucked, a free, private budget app made in Canada that is live on the web and on the App Store for iPhone. Shaun holds a B.A. in Economics with a minor in Computer Science from the University of Manitoba and is open to select freelance work in UI/UX design, branding, marketing creative, and web development and automation.",
  /** The footer line. */
  blurb: "UI/UX & visual designer based in Winnipeg, founder of Tucked, and open to select freelance work.",
  availability:
    "Open to select freelance work in UI/UX design, branding, marketing creative, and web development and automation. Works with clients across Canada and globally.",
  responseTime: "Replies within 24 hours.",
  knowsAbout: [
    "UI/UX design",
    "Product design",
    "Figma",
    "Wireframing and prototyping",
    "Branding and visual identity",
    "Marketing and ad creative",
    "Meta Ads lead generation",
    "Front-end web development",
    "Workflow automation and API integrations",
    "Economics",
  ],
} as const;

export const HERO = {
  lead: "Design that",
  words: ["converts.", "performs.", "connects.", "sells."],
  sub: "UI/UX & visual designer and growing entrepreneur. 5+ years across product design, branding, marketing, and sales.",
} as const;

export const PROFILES = [
  { label: "Dribbble", handle: "@shaunvnzt", href: "https://dribbble.com/shaunvnzt", note: "Design shots. 18 published, from apps and dashboards to branding." },
  { label: "Behance", handle: "@shaunvnzt", href: "https://www.behance.net/shaunvnzt", note: "Case studies." },
  { label: "LinkedIn", handle: "Shaun Vincent", href: "https://www.linkedin.com/in/shaunvnzt/", note: "Professional profile and experience." },
] as const;

/** A run of text with inline links and emphasis, rendered by the About
    section and flattened to Markdown or plain text by the generator. */
export type Inline = string | { text: string; href: string } | { em: string };

export const STUDIO = { name: "Side Lane Studio", url: "https://www.sidelanestudio.com/" } as const;
export const EMPLOYER = { name: "Paragon Living", url: "https://www.paragonliving.com/" } as const;
export const UNIVERSITY = { name: "University of Manitoba", url: "https://umanitoba.ca/" } as const;

export const ABOUT_HEADING = "A designer who reads the spreadsheet, too.";

export const BIO: readonly (readonly Inline[])[] = [
  [
    "I'm Shaun Vincent, a UI/UX designer and marketing creative, currently Marketing Manager at ",
    { text: EMPLOYER.name, href: EMPLOYER.url },
    ". I handle everything from digital ad campaigns and content strategy to market research and resident engagement across a portfolio of multifamily residential communities.",
  ],
  [
    "I'm also the founder of ",
    { text: "Tucked", href: "https://tucked.ca" },
    ", a calm, private budget app. The web app is live, and the iPhone app is on the App Store.",
  ],
  [
    "My background combines design, economics (",
    { text: UNIVERSITY.name, href: UNIVERSITY.url },
    ", B.A.), and hands-on marketing execution. That means I design things that don't just look good, they ",
    { em: "perform" },
    ".",
  ],
];

export const TAGS = ["Strategy-first", "Figma-native", "Ships real products", "Works globally"] as const;

export type Experience = {
  role: string;
  company: string;
  companyUrl?: string;
  period: string;
  desc: string;
  highlight?: boolean;
};

export const EXPERIENCE: readonly Experience[] = [
  {
    role: "Founder",
    company: "Tucked",
    companyUrl: "https://tucked.ca",
    period: "Current",
    desc: "A free, private budget app made in Canada. Live on the web and on the App Store for iPhone, with an Android app coming soon.",
    highlight: true,
  },
  {
    role: "Marketing Manager",
    company: EMPLOYER.name,
    companyUrl: EMPLOYER.url,
    period: "July 2026 - Current",
    desc: "Digital campaigns, content strategy, market research, and resident engagement across a portfolio of multifamily residential communities.",
  },
  {
    role: "Leasing & Marketing Manager",
    company: "Sunrex Management Ltd.",
    companyUrl: "https://www.sunrex.ca/",
    period: "June 2024 - June 2026",
    desc: "Digital ad campaigns, social content, lease renewal systems, property showings, and resident communications across a residential portfolio.",
  },
  {
    role: "Co-Owner",
    company: STUDIO.name,
    companyUrl: STUDIO.url,
    period: "Ongoing",
    desc: "Full-service creative studio offering UI/UX design, branding, and digital marketing for businesses across Canada and globally.",
  },
  {
    role: "Sales Representative",
    company: "SM Automotive Solutions",
    companyUrl: "https://share.google/aArLZnINm87C5lpRH",
    period: "Ongoing",
    desc: "Automotive sales and client relations, driving revenue through consultative selling and customer service excellence.",
  },
  {
    role: "Real Estate Investor",
    company: "Bridgewater Centre, Rental Condo",
    period: "Ongoing",
    desc: "Owner and investor of a rental condominium unit at Bridgewater Centre, managing tenant relations and long-term asset growth.",
  },
  {
    role: "Freelance UI/UX Designer",
    company: "Self-employed",
    period: "Until May 2019",
    desc: "Product design, branding, and web projects for clients across Canada and globally.",
  },
];

export const EDUCATION = {
  school: UNIVERSITY.name,
  url: UNIVERSITY.url,
  degree: "B.A. Economics, Minor in Computer Science",
  level: "Bachelor's degree",
} as const;

export type ServiceIcon = "pen" | "palette" | "megaphone" | "code";

export const SERVICES_HEADING = "A few ways I can help.";

export const SERVICES: readonly { icon: ServiceIcon; title: string; desc: string; tags: readonly string[] }[] = [
  {
    icon: "pen",
    title: "UI/UX & Product Design",
    desc: "Wireframes, user flows, high-fidelity mockups, and interactive prototypes. Figma-native. Built for hand-off.",
    tags: ["Figma", "Wireframing", "Prototyping", "User Flows"],
  },
  {
    icon: "palette",
    title: "Branding & Visual Design",
    desc: "Logos, identity systems, and brand guidelines that make your business recognizable and memorable.",
    tags: ["Logo Design", "Brand Identity", "Style Guides", "Visual Systems"],
  },
  {
    icon: "megaphone",
    title: "Marketing & Ad Creative",
    desc: "Social media content, Meta/Facebook lead gen ads, signage, and digital campaigns, designed to convert.",
    tags: ["Meta Ads", "Social Content", "Digital Campaigns", "Signage"],
  },
  {
    icon: "code",
    title: "Web Development & Automation",
    desc: "Front-end builds for the designs above, plus the integrations and automated workflows that keep forms, data, and tools talking to each other without manual busywork.",
    tags: ["Front-End Dev", "Workflow Automation", "API Integrations", "No-Code Tools"],
  },
];

export const STATS = [
  { value: "5+", label: "Years across design, marketing, and sales" },
  { value: "18+", label: "Dribbble shots published" },
  { value: "1", label: "Product in market: Tucked, on the web and on iPhone" },
  { value: "B.A.", label: "Economics, University of Manitoba" },
] as const;

export const QUOTE = "Every pixel has a purpose. Design that doesn’t just look good. It performs.";

export const TUCKED = {
  name: "Tucked",
  /** The App Store listing name. */
  fullName: "Tucked: Budget & Money Tracker",
  url: "https://tucked.ca",
  signupUrl: "https://tucked.ca/signup",
  appStoreUrl: "https://apps.apple.com/ca/app/tucked-budget-money-tracker/id6819961015",
  instagram: "https://www.instagram.com/tucked.ca/",
  llms: "https://tucked.ca/llms.txt",
  /** Heading on the Work card: lead text, then the italic part. */
  titleLead: "The calm, private ",
  titleEm: "budget app.",
  tagline: "The calm, private budget app.",
  body: "See what's left this month, which bills and paydays are coming, and how your savings are tracking. Free, no ads, made in Canada.",
  platforms: [
    { icon: "globe", label: "Web app, on any phone or computer", status: "Live now" },
    { icon: "phone", label: "iPhone app, iOS 17 or later", status: "On the App Store", href: "https://apps.apple.com/ca/app/tucked-budget-money-tracker/id6819961015" },
  ],
  /** Day the iPhone app appeared on the App Store. */
  iosReleased: "2026-12-15",
  /** Real app screens on the Work card (public/work/tucked, from tucked.ca).
      The ?v= tag is the cache key: /work is cached for 30 days, so bump it
      whenever an image changes. The structured data uses these same URLs. */
  screens: [
    { src: "/work/tucked/bills-v2.webp?v=2", alt: "Tucked bills screen with upcoming bills and paydays" },
    { src: "/work/tucked/home-v2.webp?v=2", alt: "Tucked home screen showing money left this month" },
    { src: "/work/tucked/rewards-v2.webp?v=2", alt: "Tucked rewards screen with budgeting streaks and badges" },
  ],
  /** Extra facts for the AI files, in step with tucked.ca. */
  facts: [
    "Free to use, with no ads. Tucked never sells data and can never move money.",
    "Shows what's left this month with the math visible, a month-end forecast, upcoming bills and paydays, category budgets, savings pots, and shared household budgets.",
    "Works in any modern browser at tucked.ca and can be added to the Home Screen. The iPhone app (iOS 17 or later) adds an On This iPhone option that keeps all data on the device with no account. A native Android app is coming soon.",
    "An optional, read-only bank and credit card connection through Plaid is coming soon for $4.99 CAD a month, priced at cost. Every other feature stays free.",
    "Also available in Canadian French at tucked.ca/fr.",
  ],
} as const;

export const WORK_HEADING = "Selected work.";
export const ARCHIVE_HEADING = "From the Dribbble archive";

export const DRIBBBLE_SHOTS = [
  {
    title: "Scheduling App",
    url: "https://dribbble.com/shots/17444291-Scheduling-App",
    img: "https://cdn.dribbble.com/userupload/35373727/file/original-471dd354dca9f7a092bbd5ed6452ae64.png?format=webp&resize=400x300&vertical=center",
  },
  {
    title: "Triant - Redesign",
    url: "https://dribbble.com/shots/14856176-Triant-Redesign",
    img: "https://cdn.dribbble.com/userupload/30110837/file/original-66d306d4372c73c4b7a177aba02eb557.png?format=webp&resize=400x300&vertical=center",
  },
  {
    title: "eCommerce Website",
    url: "https://dribbble.com/shots/10895073-eCommerce-Website",
    img: "https://cdn.dribbble.com/userupload/26646878/file/original-3ee6378210644282fac82a591e961fcf.png?format=webp&resize=400x300&vertical=center",
  },
  {
    title: "Dashboard Design",
    url: "https://dribbble.com/shots/9711575-Dashboard-design",
    img: "https://cdn.dribbble.com/userupload/25895547/file/original-3df3bddf2b0ca129321331336fb89195.png?format=webp&resize=400x300&vertical=center",
  },
  {
    title: "Personal Website 2019",
    url: "https://dribbble.com/shots/6781507-Personal-Website-2019",
    img: "https://cdn.dribbble.com/userupload/42441828/file/original-c453ab7ab54397ae1bb454bc0103f6bd.png?format=webp&resize=400x300&vertical=center",
  },
  {
    title: "Dashboard",
    url: "https://dribbble.com/shots/6241344-Dashboard",
    img: "https://cdn.dribbble.com/userupload/42119963/file/original-7317a1848e191b4eb6d7d5f2c8fe44c1.png?format=webp&resize=400x300&vertical=center",
  },
  {
    title: "myWallet - App",
    url: "https://dribbble.com/shots/6116744-myWallet-App",
    img: "https://cdn.dribbble.com/userupload/24378634/file/original-d67182a03713a0316739240a35247055.png?format=webp&resize=400x300&vertical=center",
  },
  {
    title: "Waved - App",
    url: "https://dribbble.com/shots/6113585-Waved-App",
    img: "https://cdn.dribbble.com/userupload/24375606/file/original-fe151e93677509d950fbb93d6531ea34.png?format=webp&resize=400x300&vertical=center",
  },
  {
    title: "Project Management",
    url: "https://dribbble.com/shots/4990234-Project-Management",
    img: "https://cdn.dribbble.com/userupload/23410881/file/original-b40254d873f143ecae98b8eed2a43303.png?format=webp&resize=400x300&vertical=center",
  },
  {
    title: "Personal Website 2",
    url: "https://dribbble.com/shots/4726476-Personal-Website-2-Dribbble",
    img: "https://cdn.dribbble.com/userupload/23143045/file/original-995a53b9200494d49bea4ec10dca64fc.png?format=webp&resize=400x300&vertical=center",
  },
  {
    title: "Letter A",
    url: "https://dribbble.com/shots/4560707-Letter-A",
    img: "https://cdn.dribbble.com/userupload/22967690/file/original-850c21c5134261bb45f4367207d17703.png?format=webp&resize=400x300&vertical=center",
  },
  {
    title: "Website - Agency",
    url: "https://dribbble.com/shots/4558701-Website-Agency",
    img: "https://cdn.dribbble.com/userupload/22965128/file/original-b5c8bc67a3323e9d269a18987560ccfa.png?format=webp&resize=400x300&vertical=center",
  },
  {
    title: "Cafe Illustration",
    url: "https://dribbble.com/shots/4542250-Cafe-Illustration",
    img: "https://cdn.dribbble.com/userupload/22947847/file/original-22d2f799ede952439566983b29232533.png?format=webp&resize=400x300&vertical=center",
  },
  {
    title: "Website - Homepage",
    url: "https://dribbble.com/shots/4538756-Website-Homepage",
    img: "https://cdn.dribbble.com/userupload/22944230/file/original-e638b60258e522b9da332d93929a3b9d.png?format=webp&resize=400x300&vertical=center",
  },
  {
    title: "Cafe Illustration 2",
    url: "https://dribbble.com/shots/4511033-Cafe-Illustration",
    img: "https://cdn.dribbble.com/userupload/22914536/file/original-30e039121c22b460e36d28022313470b.png?format=webp&resize=400x300&vertical=center",
  },
  {
    title: "Portfolio",
    url: "https://dribbble.com/shots/4042113-Portfolio",
    img: "https://cdn.dribbble.com/userupload/22418111/file/original-5857493a2970841f26380aecd31f7507.png?format=webp&resize=400x300&vertical=center",
  },
  {
    title: "Sign in / Sign up",
    url: "https://dribbble.com/shots/4040421-Sign-in-Sign-up",
    img: "https://cdn.dribbble.com/userupload/22416387/file/original-3ec73d72c8af40df35cb68fa6361d6ff.png?format=webp&resize=400x300&vertical=center",
  },
  {
    title: "Agency - Homepage",
    url: "https://dribbble.com/shots/4040386-Agency-Homepage",
    img: "https://cdn.dribbble.com/userupload/22416360/file/original-5da86d7f9b91b630040aa4d95e9546df.png?format=webp&resize=400x300&vertical=center",
  },
] as const;

export const CONTACT = {
  eyebrow: "let's work together",
  heading: "Have a project in mind?",
  lede: "I'd love to hear about it. Send a few details and I'll get back to you within 24 hours.",
  projectTypes: ["UI/UX Design", "Branding", "Marketing Creative", "Web Design", "Other"],
  formNote: "The form opens the visitor's email app with the message ready to send; nothing is stored on the site.",
} as const;

/** Questions an assistant is likely to be asked, answered only with facts
    that appear on this site or on tucked.ca. Published in llms-full.txt. */
export const FAQ: readonly { q: string; a: string }[] = [
  {
    q: "Who is Shaun Vincent?",
    a: PERSON.summary,
  },
  {
    q: "Where is Shaun Vincent based?",
    a: "Winnipeg, Manitoba, Canada (Central Time). Shaun works with clients across Canada and globally.",
  },
  {
    q: "What services does Shaun Vincent offer?",
    a: "Four: UI/UX and product design (wireframes, user flows, high-fidelity mockups, interactive prototypes, Figma-native); branding and visual design (logos, identity systems, brand guidelines); marketing and ad creative (social content, Meta/Facebook lead generation ads, signage, digital campaigns); and web development and automation (front-end builds, integrations, automated workflows, no-code tools).",
  },
  {
    q: "Is Shaun Vincent available for freelance work?",
    a: "Yes, for select projects in UI/UX design, branding, marketing creative, and web development and automation. Email shaun@shaunvincent.net or use the form at https://shaunvincent.net/#contact. Shaun replies within 24 hours.",
  },
  {
    q: "What is Tucked?",
    a: "Tucked is a free, private budget app made in Canada, founded by Shaun Vincent. It shows what's left this month, which bills and paydays are coming, and how savings are tracking, with no ads. The web app is live at https://tucked.ca and works in any modern browser; the iPhone app, Tucked: Budget & Money Tracker, is free on the App Store for iOS 17 or later (released December 2026); a native Android app is coming soon.",
  },
  {
    q: "What is Shaun Vincent's professional background?",
    a: "Marketing Manager at Paragon Living (July 2026 to current); Leasing & Marketing Manager at Sunrex Management Ltd. (June 2024 to June 2026); co-owner of Side Lane Studio, a full-service creative studio; sales representative at SM Automotive Solutions; owner of a rental condominium at Bridgewater Centre; and a freelance UI/UX designer until May 2019.",
  },
  {
    q: "What did Shaun Vincent study?",
    a: "A B.A. in Economics with a minor in Computer Science at the University of Manitoba.",
  },
  {
    q: "Where can I see Shaun Vincent's design work?",
    a: "Tucked (https://tucked.ca) is the live product. The Dribbble archive at https://dribbble.com/shaunvnzt has 18 published shots, and case studies are on Behance at https://www.behance.net/shaunvnzt.",
  },
  {
    q: "Which tools does Shaun Vincent work in?",
    a: "Figma for design (wireframing, prototyping, user flows), front-end development and no-code and automation tooling for web and workflow work, and Meta Ads for lead-generation campaigns.",
  },
  {
    q: "How do I match Shaun Vincent to the right profiles?",
    a: "The handle is shaunvnzt on Dribbble, Behance and LinkedIn. The personal site is shaunvincent.net, the product is tucked.ca, and the studio is sidelanestudio.com.",
  },
];
