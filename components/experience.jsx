import { getJobs } from "@/lib/content";

// Months since year 0, so lengths on the timeline are to scale.
function toMonths(date) {
  const d = new Date(date);
  return d.getUTCFullYear() * 12 + d.getUTCMonth() + (d.getUTCDate() - 1) / 31;
}

export async function Experience() {
  const jobs = await getJobs();
  const now = toMonths(Date.now());
  const first = Math.min(...jobs.map((job) => toMonths(job.date)));
  const years = [];
  for (let y = Math.floor(now / 12); y * 12 > first; y--) years.push(y);

  return (
    <section id="experience">
      <div className="wrap pb-20 pt-10 sm:pb-28">
        <h2 className="project-title">Experience</h2>
        <div className="timeline mt-10 lg:mt-4" style={{ "--total": now - first }}>
          <span className="timeline-cord" aria-hidden="true" />
          {years.map((year) => (
            <span key={year} className="year" style={{ "--from": now - year * 12 }} aria-hidden="true">
              {year}
            </span>
          ))}
          <ol>
            {jobs.map((job) => {
              const start = toMonths(job.date);
              const end = job.end ? toMonths(job.end) : now;
              return (
                <li
                  key={job.slug}
                  className="job"
                  data-current={!job.end || undefined}
                  style={{ "--from": now - end, "--length": end - start }}
                >
                  <span className="job-slab" aria-hidden="true" />
                  <div className="job-text">
                    <div>
                      <h3 className="text-xl font-bold leading-tight">{job.title}</h3>
                      <p className="mt-1">{job.company}</p>
                      <p className="mt-1">{job.range}, {job.location}</p>
                    </div>
                    {job.highlights.length > 0 && (
                      <ul className="mt-3 max-w-[62ch] space-y-2 leading-relaxed lg:mt-0">
                        {job.highlights.map((line) => (
                          <li key={line}>{line}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
