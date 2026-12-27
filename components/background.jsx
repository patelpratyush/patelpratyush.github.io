import { skills } from "@/data/skills";

export function Background() {
  return (
    <section className="wrap grid gap-16 py-20 sm:py-28 lg:grid-cols-2">
      <div className="flex flex-col gap-14">
        <div>
          <h2 className="display text-3xl sm:text-4xl">Research</h2>
          <p className="mt-6 max-w-[34ch] text-xl font-semibold leading-snug">
            <a className="link" href="https://doi.org/10.1109/NLBSE66842.2025.00008">
              Synthesizing Access Control Policies Using Large Language Models
            </a>
          </p>
          <p className="mt-3">Adarsh Vatsa, Pratyush Patel, William Eiers. NLBSE 2025.</p>
        </div>
        <div>
          <h2 className="display text-3xl sm:text-4xl">Education</h2>
          <p className="mt-6 text-xl font-semibold">Stevens Institute of Technology</p>
          <p className="mt-3">MS in Computer Science, May 2026</p>
          <p className="mt-1">BS in Computer Science, May 2025</p>
          <p className="mt-1">Edwin A. Stevens Scholarship, Dean&apos;s List</p>
        </div>
      </div>
      <div>
        <h2 className="display text-3xl sm:text-4xl">Skills</h2>
        <dl className="mt-6 flex flex-col gap-5">
          {skills.map((group) => (
            <div key={group.category}>
              <dt className="font-bold">{group.category}</dt>
              <dd className="mt-1 max-w-[60ch] leading-relaxed">{group.items}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
