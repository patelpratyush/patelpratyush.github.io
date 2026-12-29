export function Background() {
  return (
    <section className="wrap">
      <div className="threaded pb-16 sm:pb-20">
        <span className="timeline-cord" aria-hidden="true" />
        <p>
          The rest is in{" "}
          <a className="link font-semibold" href="/pratyush-patel-resume.pdf">my resume (PDF)</a>.
        </p>
        <h2 className="mt-14 text-xl font-bold">Research</h2>
        <p className="mt-3 max-w-[24ch] text-[1.65rem] font-bold leading-tight tracking-tight sm:text-4xl">
          <a className="link" href="https://doi.org/10.1109/NLBSE66842.2025.00008">
            Synthesizing Access Control Policies Using Large Language Models
          </a>
        </p>
        <p className="mt-4">Adarsh Vatsa, Pratyush Patel, William Eiers. NLBSE 2025.</p>
        <div className="mt-14 grid gap-x-12 gap-y-10 lg:grid-cols-2">
          <div>
            <h2 className="text-xl font-bold">Education</h2>
            <p className="mt-3 max-w-[48ch] leading-relaxed">
              MS (2026) and BS (2025) in computer science, Stevens Institute of Technology. Edwin A.
              Stevens Scholarship, Dean’s List.
            </p>
          </div>
          <div>
            <h2 className="text-xl font-bold">Skills</h2>
            <p className="mt-3 max-w-[48ch] leading-relaxed">
              Python, SQL, Go, Java and TypeScript. FastAPI, Next.js, Spring Boot, PostgreSQL, SQL
              Server, Docker, AWS and Terraform.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
