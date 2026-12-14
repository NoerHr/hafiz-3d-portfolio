export type Project = {
  id: string;
  title: string;
  tagline: string;
  stack: string[];
  /** "repo" | "live" — what the primary link points to */
  linkKind: "repo" | "live";
  linkLabel: string;
  link: string;
  /** Skill ids (see content/skills.ts) this project evidences */
  skills: string[];
  caseStudy: {
    context: string;
    problem: string;
    process: string;
    evidence: string;
    results: string;
  };
};

export const TBD = "Details to be added. Hafiz to confirm.";

export const projects: Project[] = [
  {
    id: "wrm-board",
    title: "WRM Board",
    tagline:
      "Warehouse & resource management for a garment manufacturer, live as an anonymized demo.",
    stack: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Prisma"],
    linkKind: "live",
    linkLabel: "Live demo",
    link: "https://wrm-board-demo.vercel.app",
    skills: [
      "typescript",
      "react",
      "nextjs",
      "data-analysis",
      "data-validation",
      "qa",
      "excel",
      "inventory",
      "warehouse",
      "project-mgmt",
      "git",
      "github",
      "frontend",
    ],
    caseStudy: {
      context:
        "A warehouse & resource management system built for a garment manufacturer. A real production app, published here as an anonymized demo running on dummy data.",
      problem:
        "Stock was tracked by hand across warehouses: no single ledger, no approval trail for purchase requests, and labels printed manually.",
      process:
        "I designed a ledger-based stock model with a purchase-request flow (DRAFT → APPROVED → ACC_FD → ORDER → DONE), Code 128 barcodes + QR labels, and 8-role access control. Built with Next.js + Prisma.",
      evidence:
        "Working demo on dummy data: ledger, PR flow, barcode/QR printing and role-based access all functional in the repo.",
      results:
        "The demo runs end to end on dummy data, the same code that ran in production. It taught me how ledger design keeps stock truthful under real operations.",
    },
  },
  {
    id: "task-management",
    title: "Marketing Task Management",
    tagline:
      "A marketing task management web app with dashboard, kanban board, approval inbox, calendar, and reminders. Live on Vercel.",
    stack: ["React", "TypeScript", "Tailwind CSS", "Prisma"],
    linkKind: "live",
    linkLabel: "Live demo",
    link: "https://marketing-task-app.vercel.app/",
    skills: [
      "typescript",
      "react",
      "frontend",
      "project-mgmt",
      "figma",
      "git",
      "github",
    ],
    caseStudy: {
      context:
        "A task management app for a marketing team, planned with a full design spec first (SRS, user flows, ERD) and then built as a real full-stack app: React front end, API backend with Prisma, deployed on Vercel.",
      problem:
        "Marketing tasks, approvals, and deadlines were scattered, with no single board to see what is due, who owns it, and what is waiting for approval.",
      process:
        "I wrote the product spec first, then built the app from it: dashboard, kanban board with approval inbox, calendar, notifications, and a daily reminder cron. React 19 + Vite + TypeScript front end, Prisma-backed API.",
      evidence:
        "Live app on Vercel; the spec documents (SRS, sequence diagrams, ERD, timeline) are kept alongside the code.",
      results:
        "A working full-stack task board that went from written spec to deployed product, instead of starting from a blank page.",
    },
  },
  {
    id: "creatorkit-ai",
    title: "CreatorKit AI",
    tagline: "AI toolkit for UGC creators, built with React + Vite, Gemini BYOK.",
    stack: ["React", "Vite", "Gemini (BYOK)"],
    linkKind: "live",
    linkLabel: "Live demo",
    link: "https://noerhr.github.io/UGC-affliate/",
    skills: ["react", "javascript", "typescript", "frontend", "git", "github"],
    caseStudy: {
      context:
        "An AI tool for UGC creators that drafts and assembles creator content with Google's Gemini API. Bring your own key.",
      problem:
        "Creators spend hours drafting and re-drafting UGC scripts and briefs by hand.",
      process:
        "React + Vite front end wired to Gemini. The user's own API key powers generation, so no server and no key of mine is ever exposed.",
      evidence:
        "Repo builds clean; needs a Gemini API key at runtime (BYOK).",
      results: TBD,
    },
  },
  {
    id: "ai-comment-filter",
    title: "AI Comment Filter",
    tagline:
      "Indonesian comment filter with sentiment × toxicity + sarcasm & slang detection. F1 0.879.",
    stack: ["Python", "FastAPI", "Streamlit"],
    linkKind: "live",
    linkLabel: "Live demo",
    link: "https://uas-ai-penyaring-komentar-3peydr2rjxp7x9ca43dwgy.streamlit.app/",
    skills: ["data-analysis", "data-validation", "qa", "data-annotation"],
    caseStudy: {
      context:
        "A comment filter for Indonesian social media that scores sentiment and toxicity, including sarcasm and slang, built as a university AI final project (UAS).",
      problem:
        "Indonesian comments are full of slang and sarcasm that break off-the-shelf sentiment tools.",
      process:
        "Trained and evaluated a classifier on Indonesian comment data, then served it behind a FastAPI /predict endpoint with a Streamlit demo UI.",
      evidence:
        "F1 score 0.879 on the test set; the /predict endpoint was verified live; Streamlit demo in the repo.",
      results:
        "A working filter that handles the hard cases, sarcasm and slang, not just clean textbook sentences.",
    },
  },
  {
    id: "lost-found",
    title: "Campus Lost & Found",
    tagline: "Campus Lost & Found Management System, an SDLC class project.",
    stack: ["React", "Vite"],
    linkKind: "live",
    linkLabel: "Live demo",
    link: "https://noerhr.github.io/Lost-Found_SDLC/",
    skills: [
      "react",
      "javascript",
      "project-mgmt",
      "team-leadership",
      "frontend",
      "git",
      "github",
    ],
    caseStudy: {
      context:
        "A lost-and-found management system for campus, built as an SDLC class project with a full team following the software development life cycle.",
      problem:
        "Lost items on campus had no central place to be reported, matched and claimed.",
      process:
        "Followed SDLC end to end: requirements, design, build, testing, as a team; I contributed across the React front end.",
      evidence: "Working system in the repo; SDLC documentation included.",
      results: TBD,
    },
  },
  {
    id: "scorenest",
    title: "ScoreNest",
    tagline:
      "Sports-prediction Webflow template with a navy and amber design system, 12-page HTML staging.",
    stack: ["Webflow", "HTML", "CSS"],
    linkKind: "live",
    linkLabel: "Live staging",
    link: "https://noerhr.github.io/scorenest-staging/",
    skills: ["figma", "frontend", "javascript", "git", "github"],
    caseStudy: {
      context:
        "A sports-prediction Webflow template (ScoreNest) with a navy/amber design system, built as a portfolio piece and a sellable HTML template.",
      problem: TBD,
      process:
        "Designed the full 12-page system in Webflow (Sora + Inter, navy #0F2440 / amber #F59E0B), then shipped a no-budget HTML/CSS staging version on GitHub Pages.",
      evidence:
        "Full 12-page staging live; creator verification completed on Webflow.",
      results: TBD,
    },
  },
  {
    id: "workspace-app-shell",
    title: "Workspace App Shell",
    tagline:
      "De-branded demo of a TWM internal workspace app, same code, no company branding.",
    stack: ["React", "TypeScript"],
    linkKind: "live",
    linkLabel: "Live demo",
    link: "https://noerhr.github.io/workspace-app-shell-demo/",
    skills: ["react", "typescript", "frontend", "git", "github"],
    caseStudy: {
      context:
        "A de-branded public demo of an internal workspace app I built at TWM, with company branding removed so the work can be shown without sharing private company material.",
      problem:
        "Internal work can't be shown publicly with company branding and data attached.",
      process:
        "Stripped all company branding (21 files) and internal references, keeping the real app shell and interactions intact.",
      evidence:
        "Live demo on GitHub Pages; zero company brand strings remain.",
      results: TBD,
    },
  },
  {
    id: "token-launch-radar",
    title: "Token Launch Radar",
    tagline:
      "Data dashboard ranking 200 pre-token protocols by implied launch value, from a dated DefiLlama snapshot.",
    stack: ["TypeScript", "Node.js", "JavaScript", "DefiLlama data"],
    linkKind: "live",
    linkLabel: "Live dashboard",
    link: "https://noerhr.github.io/token-launch-radar/",
    skills: [
      "typescript",
      "javascript",
      "data-analysis",
      "data-validation",
      "frontend",
      "git",
      "github",
    ],
    caseStudy: {
      context:
        "A data product built for a make.fun bounty: rank crypto protocols that have no token yet by what a future token launch might be worth, using a sealed DefiLlama snapshot dated 14 November 2026. The board covers all 40 watchlist protocols plus 160 earlier ones, with 24 live-token protocols separated at market cap.",
      problem:
        "Pre-token protocols have no price to compare. Raw TVL alone does not say which ones carry the most launch value, and watchlists hide the long tail below the usual floors.",
      process:
        "I built one transparent model (radar-2) from the snapshot's own figures: a TVL tier multiple, seven-day TVL growth, maturity, and a chain-breadth bonus. A Node.js TypeScript generator with no dependencies turns the snapshot into a static offline dashboard with search, filters, a per-protocol model breakdown, and a sandbox that re-ranks the board. Every row also carries a seven-step farm plan derived from its category, chain, TVL, and age.",
      evidence:
        "Live dashboard on GitHub Pages with the full 200-row board from the 14 November 2026 snapshot, sortable and filterable. In that snapshot Steakhouse Financial ranks first at an implied $545.8M. The data is a dated snapshot, not a live feed.",
      results:
        "A complete data pipeline from sealed snapshot to ranked, explainable board, where every number on screen can be traced back to the model instead of a black box.",
    },
  },
];
