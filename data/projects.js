export const projects = [
  {
    slug: "counterseal",
    title: "Counterseal",
    summary: "Stops AI agents from handing each other more permission than they were given.",
    details: [
      "A Go authorization engine uses Ed25519-signed delegation envelopes and policy checks to block agents from expanding inherited permissions, extending resource access, or weakening approval requirements.",
      "A PostgreSQL-backed control API, MCP tool gateway, and Java/Spring Boot workflow feed a Next.js dashboard for authorizing tool calls, collecting operator approvals, and recording audit events.",
    ],
    tech: "Go, Spring Boot, PostgreSQL, Next.js",
    repo: "https://github.com/patelpratyush/Counterseal",
    image: {
      src: "/projects/counterseal.png",
      width: 1130,
      height: 592,
      alt: "Counterseal's authority map: two agent handoffs allowed, one delegation denied",
    },
    panel: "bg-[#1C2959]",
    accent: "text-cornflower",
  },
  {
    slug: "f1-insight-hub",
    title: "F1 Insight Hub",
    summary: "Live race data, plus a simulator that predicts who finishes where.",
    details: [
      "A FastAPI backend and async workers ingest race results, telemetry, and weather, and stream session timing to a Next.js dashboard over Server-Sent Events.",
      "An Elo-style driver and team rating model drives a NumPy-vectorized Monte Carlo race simulator. Backtested on 275 races, its predicted order had a 0.80 average rank correlation with the real one.",
    ],
    tech: "Python, FastAPI, Next.js, TypeScript, PostgreSQL, Redis",
    repo: "https://github.com/patelpratyush/F1-Insight-Hub",
    live: "https://f1-insight-hub.vercel.app",
    image: {
      src: "/projects/f1-insight-hub.png",
      width: 1440,
      height: 660,
      alt: "F1 Insight Hub home page with the 2026 champion and final drivers' standings",
    },
    panel: "bg-[#48310A]",
    accent: "text-marigold",
  },
  {
    slug: "faultline",
    title: "Faultline",
    summary: "Breaks database clusters on purpose, then checks whether they told the truth.",
    details: [
      "A Go fault-injection harness and Wing–Gong linearizability checker test 3-node etcd and NATS clusters under partitions, node kills, and packet loss.",
      "Validated on 100 distinct seeded runs across 35K+ operations. The checker at the top of this page is a small version of the same idea.",
    ],
    tech: "Go, Docker, etcd, NATS JetStream",
    repo: "https://github.com/patelpratyush/faultline",
    panel: "bg-fault",
    accent: "text-coral",
  },
];

export const earlierProjects = [
  { title: "ResumeSharp", summary: "AI resume analysis", href: "https://github.com/patelpratyush/ResumeSharp" },
  { title: "Portfolio Optimizer", summary: "Asset return forecasting", href: "https://github.com/patelpratyush/AI-Powered-Portfolio-Optimizer" },
  { title: "ProfessAI", summary: "Professor recommendations with RAG", href: "https://github.com/patelpratyush/Rate-My-Prof" },
  { title: "FlashGenie", summary: "AI flashcards", href: "https://github.com/patelpratyush/AI-Flashcards" },
  { title: "Financeer", summary: "Financial analysis dashboard", href: "https://github.com/patelpratyush/Financeer" },
];
