export const projects = [
  {
    slug: "counterseal",
    title: "Counterseal",
    summary: "Keeps AI agents from giving each other more access than they have.",
    details: [
      "When one AI agent hands work to another, the second one shouldn't end up with more access than the first. I wrote a Go engine that signs every handoff with Ed25519 and blocks it if it adds permissions, reaches new resources, or loosens the approval rules.",
      "Around that there's an API on PostgreSQL, a gateway for MCP tools, a Spring Boot workflow, and a Next.js dashboard where a person can approve tool calls and look back at what happened.",
    ],
    tech: "Go, Spring Boot, PostgreSQL, Next.js",
    repo: "https://github.com/patelpratyush/Counterseal",
    image: {
      src: "/projects/counterseal-map.png",
      width: 788,
      height: 510,
      alt: "Counterseal's authority map: two agent handoffs allowed, one delegation denied",
    },
    accent: "text-cornflower",
  },
  {
    slug: "f1-insight-hub",
    title: "F1 Insight Hub",
    summary: "An F1 stats site that also tries to predict races.",
    details: [
      "FastAPI and some background workers pull in race results, telemetry, and weather. Session timing streams to the Next.js site over Server-Sent Events.",
      "For predictions, I give drivers and teams an Elo-style rating, like in chess, then simulate the race over and over with NumPy. I tested it on 275 past races, and the predicted order had a 0.80 average rank correlation with the real one.",
    ],
    tech: "Python, FastAPI, Next.js, TypeScript, PostgreSQL, Redis",
    repo: "https://github.com/patelpratyush/F1-Insight-Hub",
    live: "https://f1-insight-hub.vercel.app",
    image: {
      src: "/projects/f1-standings.png",
      width: 1216,
      height: 532,
      alt: "F1 Insight Hub home page with the 2026 champion and final drivers' standings",
    },
    accent: "text-marigold",
  },
  {
    slug: "faultline",
    title: "Faultline",
    summary: "Breaks databases on purpose to see if they still give the right answers.",
    details: [
      "It's written in Go. It runs 3-node etcd and NATS clusters, cuts the network, kills nodes, and drops packets, then uses a Wing–Gong linearizability checker to see if the answers still add up.",
      "I've run it with 100 different seeds, 35K+ operations in total. The demo at the top of this page is a tiny version of it.",
    ],
    tech: "Go, Docker, etcd, NATS JetStream",
    repo: "https://github.com/patelpratyush/faultline",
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
