import Link from "next/link";

export function ProjectPage({ title, summary, children }) {
  return (
    <div className="wrap pb-24">
      <header className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 pt-5 sm:pt-7">
        <p className="text-2xl font-bold tracking-tight sm:text-3xl">
          <Link href="/">Pratyush Patel</Link>
        </p>
        <Link className="link py-2" href="/#projects">All projects</Link>
      </header>
      <main className="mt-14 sm:mt-20">
        <h1 className="project-title">{title}</h1>
        <p className="mt-4 max-w-[34ch] text-xl font-medium leading-snug sm:text-2xl">{summary}</p>
        <div className="story">{children}</div>
      </main>
    </div>
  );
}
