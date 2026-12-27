import Image from "next/image";
import { projects, earlierProjects } from "@/data/projects";

export function Projects() {
  return (
    <section id="projects" className="wrap py-20 sm:py-28">
      <h2 className="display text-4xl sm:text-6xl">Projects</h2>
      <div className="mt-10 flex flex-col gap-6 sm:mt-14 sm:gap-8">
        {projects.map((project) => (
          <article
            key={project.slug}
            className={`overflow-hidden rounded-[1.75rem] ${project.panel}`}
          >
            <div className="grid gap-x-12 gap-y-6 p-6 sm:p-10 lg:grid-cols-2">
              <div>
                <h3 className={`display text-3xl sm:text-5xl ${project.accent}`}>{project.title}</h3>
                <p className="mt-4 max-w-[34ch] text-xl font-medium leading-snug sm:text-2xl">
                  {project.summary}
                </p>
              </div>
              <div className="flex max-w-[62ch] flex-col gap-4 leading-relaxed">
                {project.details.map((text) => (
                  <p key={text}>{text}</p>
                ))}
                <p className="font-semibold">{project.tech}</p>
                <p className="flex gap-6 font-semibold">
                  {project.live && (
                    <a className="link" href={project.live}>Open {project.title}</a>
                  )}
                  <a className="link" href={project.repo}>
                    Code<span className="sr-only"> for {project.title}</span>
                  </a>
                </p>
              </div>
            </div>
            {project.image && (
              <div className="px-6 sm:px-10">
                <Image
                  {...project.image}
                  alt={project.image.alt}
                  sizes="(min-width: 1200px) 1100px, 92vw"
                  className="h-auto w-full rounded-t-xl"
                />
              </div>
            )}
          </article>
        ))}
      </div>

      <h3 className="mt-16 text-2xl font-bold">Earlier projects</h3>
      <ul className="mt-5 grid gap-x-12 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
        {earlierProjects.map((project) => (
          <li key={project.title}>
            <a className="link font-semibold" href={project.href}>{project.title}</a>
            <p>{project.summary}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
