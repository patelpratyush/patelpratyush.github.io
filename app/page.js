import { Hero } from "@/components/hero";
import { Counterseal } from "@/components/counterseal";
import { RaceStrands } from "@/components/race-strands";
import { Faultline } from "@/components/faultline";
import { EarlierProjects } from "@/components/earlier-projects";
import { Experience } from "@/components/experience";
import { Background } from "@/components/background";
import { Contact } from "@/components/contact";

export default function Home() {
  return (
    <>
      <main>
        <Hero />
        <Counterseal />
        <RaceStrands />
        <Faultline />
        <EarlierProjects />
        <Experience />
        <Background />
      </main>
      <Contact />
    </>
  );
}
