import { Hero } from "@/components/hero";
import { Projects } from "@/components/projects";
import { Experience } from "@/components/experience";
import { Background } from "@/components/background";
import { Contact } from "@/components/contact";

export default function Home() {
  return (
    <>
      <main>
        <Hero />
        <Projects />
        <Experience />
        <Background />
      </main>
      <Contact />
    </>
  );
}
