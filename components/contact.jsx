export function Contact() {
  return (
    <footer id="contact" className="bg-surface">
      <div className="wrap py-16 sm:py-20">
        <h2 className="display max-w-[16ch] text-3xl sm:text-4xl">
          Have something that needs checking?
        </h2>
        <p className="mt-8 text-lg sm:text-xl">
          <a className="link font-semibold" href="mailto:patelpratyush28@gmail.com">
            patelpratyush28@gmail.com
          </a>
        </p>
        <p className="mt-10 flex gap-8 font-semibold">
          <a className="link" href="https://www.linkedin.com/in/pratyush-patel/">LinkedIn</a>
          <a className="link" href="https://github.com/patelpratyush">GitHub</a>
        </p>
      </div>
    </footer>
  );
}
