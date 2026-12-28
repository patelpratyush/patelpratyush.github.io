import Image from "next/image";
import { projects, earlierProjects } from "@/data/projects";

export function Projects() {
  return (
    <section id="projects" className="wrap py-16 sm:py-20">
      <h2 className="display text-3xl sm:text-4xl">Projects</h2>
      <div className="mt-8 flex flex-col gap-6">
        {projects.map((project) => {
          const details = (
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
          );
          return (
            <article
              key={project.slug}
              className="grid gap-x-12 gap-y-6 raised rounded-3xl p-6 sm:p-9 lg:grid-cols-2"
            >
              <div>
                <h3 className={`display text-2xl sm:text-3xl ${project.accent}`}>{project.title}</h3>
                <p className="mb-5 mt-3 max-w-[38ch] text-lg font-medium leading-snug">
                  {project.summary}
                </p>
                {project.image && details}
              </div>
              {project.image ? (
                <div className="swing self-center">
                  <Image
                    {...project.image}
                    alt={project.image.alt}
                    sizes="(min-width: 1024px) 530px, 88vw"
                    className="screenshot h-auto w-full rounded-xl brightness-[0.85]"
                  />
                </div>
              ) : (
                details
              )}
            </article>
          );
        })}
      </div>

      <h3 className="mt-16 text-xl font-bold">Earlier projects</h3>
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
