// The cord comes down from the timeline, wraps a cleat and ends.
const CORD = "M50 -10V130M58 140C70 166 48 174 52 200V232";
const WRAPS = "M42 121L34 147M54 121L46 147M66 121L58 147";

function Knot() {
  return (
    <svg className="knot" viewBox="0 0 100 270" aria-hidden="true">
      <path d={CORD} className="knot-shadow" />
      <path d={CORD} className="knot-edge" />
      <path d={CORD} className="knot-cord" />
      <rect x="20" y="126" width="60" height="15" rx="7.5" className="ring" />
      <path d={WRAPS} className="knot-edge" />
      <path d={WRAPS} className="knot-cord" />
      <path d="M52 234L45 252M52 234L52 256M52 234L59 252" className="knot-fray" />
      <rect x="44" y="224" width="16" height="11" rx="3" className="ring" />
    </svg>
  );
}

export function Contact() {
  return (
    <footer id="contact" className="wrap">
      <div className="threaded min-h-[19rem] pb-20 pt-10 sm:pb-24">
        <Knot />
        <h2 className="project-title max-w-[13ch]">Have something that needs checking?</h2>
        <p className="mt-8 text-lg sm:text-2xl">
          <a className="link font-semibold" href="mailto:patelpratyush28@gmail.com">
            patelpratyush28@gmail.com
          </a>
        </p>
        <p className="mt-6 flex gap-8 font-semibold">
          <a className="link py-2" href="https://www.linkedin.com/in/pratyush-patel/">LinkedIn</a>
          <a className="link py-2" href="https://github.com/patelpratyush">GitHub</a>
        </p>
      </div>
    </footer>
  );
}
