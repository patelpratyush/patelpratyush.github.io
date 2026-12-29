import { Fragment } from "react";
import { earlierProjects } from "@/data/projects";

export function EarlierProjects() {
  return (
    <section>
      <div className="wrap pb-20 sm:pb-28">
        <h3 className="text-xl font-bold">Earlier projects</h3>
        <p className="mt-4 max-w-[52ch] text-lg leading-loose sm:text-xl sm:leading-loose">
          Before these I built{" "}
          {earlierProjects.map(({ title, what, href }, i) => (
            <Fragment key={title}>
              {i === earlierProjects.length - 1 && "and "}
              {what} (<a className="link font-semibold" href={href}>{title}</a>)
              {i === earlierProjects.length - 1 ? "." : ", "}
            </Fragment>
          ))}
        </p>
      </div>
    </section>
  );
}
