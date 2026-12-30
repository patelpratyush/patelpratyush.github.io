import { Checker } from "./checker";
import { ThemeToggle } from "./theme-toggle";

const LINKS = [
  ["Projects", "#projects"],
  ["Experience", "#experience"],
  ["Contact", "#contact"],
  ["Resume", "/pratyush-patel-resume.pdf"],
];

export function Hero() {
  return (
    <div className="overflow-hidden">
      <div className="wrap">
        <header className="relative flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 pt-5 sm:pt-7">
          <div>
            <p className="text-2xl font-bold tracking-tight sm:text-3xl">Pratyush Patel</p>
            <p className="mt-0.5 text-[0.85rem] sm:text-base">Forward deployed engineer at Tata Consultancy Services</p>
          </div>
          <nav aria-label="Main">
            <ul className="flex flex-wrap gap-x-4 sm:gap-x-8">
              {LINKS.map(([text, href]) => (
                <li key={href}>
                  <a className="link inline-block py-2" href={href}>{text}</a>
                </li>
              ))}
              <li className="max-sm:absolute max-sm:right-0 max-sm:top-4"><ThemeToggle /></li>
            </ul>
          </nav>
        </header>
        <h1 className="headline">I don’t trust systems until I’ve tried to break them.</h1>
        <p className="hero-intro">
          Three clients share one number. Orange blocks change it, blue blocks look it up. The
          red cord is an order of events that explains what everyone saw. Drag a block until
          there isn’t one.
        </p>
      </div>
      <Checker />
    </div>
  );
}
