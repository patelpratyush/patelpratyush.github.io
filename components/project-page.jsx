import Link from "next/link";
import { ThemeToggle } from "./theme-toggle";

export function ProjectPage({ title, summary, art, children }) {
  return (
    <div className="wrap pb-24">
      <header className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 pt-5 sm:pt-7">
        <p className="text-2xl font-bold tracking-tight sm:text-3xl">
          <Link href="/">Pratyush Patel</Link>
        </p>
        <div className="flex items-baseline gap-5 sm:gap-8">
          <Link className="link py-2" href="/#projects">All projects</Link>
          <ThemeToggle />
        </div>
      </header>
      <main className="mt-14 sm:mt-20">
        <div className={art && "with-car"}>
          <div>
            <h1 className="project-title">{title}</h1>
            <p className="mt-4 max-w-[34ch] text-xl font-medium leading-snug sm:text-2xl">{summary}</p>
          </div>
          {art}
        </div>
        <div className="story">{children}</div>
      </main>
    </div>
  );
}
