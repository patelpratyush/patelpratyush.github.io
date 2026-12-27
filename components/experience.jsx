import { getJobs } from "@/lib/content";

const AXIS_START = 2024.5;

function toYears(date) {
  const d = new Date(date);
  return d.getUTCFullYear() + (d.getUTCMonth() + (d.getUTCDate() - 1) / 31) / 12;
}

export async function Experience() {
  const jobs = await getJobs();
  const now = toYears(Date.now());
  const axisEnd = Math.floor(now) + 1;
  const position = (year) => ((year - AXIS_START) / (axisEnd - AXIS_START)) * 100;
  const years = [];
  for (let y = Math.ceil(AXIS_START); y < axisEnd; y++) years.push(y);

  return (
    <section id="experience" className="bg-surface py-20 sm:py-28">
      <div className="wrap">
        <h2 className="display text-4xl sm:text-6xl">Experience</h2>
        <ol className="mt-12 flex flex-col gap-14 sm:mt-16 sm:gap-20">
          {jobs.map((job) => {
            const start = position(toYears(job.date));
            const end = position(job.end ? toYears(job.end) : now);
            return (
              <li key={job.slug}>
                <div aria-hidden="true">
                  <div className="relative h-6 text-sm">
                    {years.map((year) => (
                      <span key={year} className="absolute" style={{ left: `${position(year)}%` }}>
                        {year}
                      </span>
                    ))}
                  </div>
                  <div className="relative h-6 rounded-full bg-white/10">
                    <span
                      className={`absolute inset-y-0 min-w-6 rounded-full ${job.end ? "bg-cornflower" : "bg-marigold"}`}
                      style={{ left: `min(${start}%, 100% - 1.5rem)`, width: `${end - start}%` }}
                    />
                  </div>
                </div>
                <div className="mt-6 grid gap-x-12 gap-y-4 lg:grid-cols-[2fr_3fr]">
                  <div>
                    <h3 className="text-2xl font-bold">{job.title}</h3>
                    <p className="mt-1 text-lg">{job.company}</p>
                    <p className="mt-1">{job.range}, {job.location}</p>
                  </div>
                  {job.highlights.length > 0 && (
                    <ul className="flex max-w-[70ch] list-disc flex-col gap-3 pl-5 leading-relaxed">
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
    </section>
  );
}
