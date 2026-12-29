import { BaselineDemo } from "@/components/baseline-demo";
import { ProjectPage } from "@/components/project-page";
import { projectMetadata } from "@/lib/project-metadata";

export const metadata = projectMetadata(
  "F1 Insight Hub",
  "An F1 stats site that also tries to predict races, and the one-line rule that beat my model in 2026."
);

export default function Page() {
  return (
    <ProjectPage
      title="F1 Insight Hub"
      summary="An F1 stats site that also tries to predict races."
    >
      <section>
        <h2>The problem</h2>
        <p>
          Given everything known before a race, who wins, and where does everyone else finish?
        </p>
        <p>
          My model rates drivers and teams from their past results, adds the starting order, and
          simulates the race thousands of times. To test it, I replay old seasons one race at a
          time, and it only gets to see what happened before each race.
        </p>
      </section>

      <section>
        <h2>What surprised me</h2>
        <p>
          I was comparing the predictions with real results from 2026. Simply picking whoever
          started first got 61% of the winners. My model got 39%.
        </p>
        <p>My first instinct was that something was wrong with the model.</p>
      </section>

      <BaselineDemo />

      <p className="pull">It made me realize how strong a simple baseline can be.</p>

      <section>
        <h2>Is the model any use?</h2>
        <p>
          A bit. Over all 275 races since 2014, its favourite won 57% of the time, against 55% for
          whoever started first. That’s close.
        </p>
        <p>
          It’s more useful for the full finishing order. Its average rank correlation with the real
          order is 0.80, where 1 is perfect. Assuming everyone finishes where they started gets
          0.77. In 2026 the simple version won that one too, 0.81 to 0.80.
        </p>
      </section>

      <section>
        <h2>What I’d do differently</h2>
        <p>I’d set up simple baselines from day one, before building anything clever.</p>
        <p>
          I’d also check the historical data more carefully before spending time on complex models
          and simulations. The first version of this one was scored on the wrong starting order,
          because qualifying positions were missing from its data.
        </p>
        <p className="flex flex-wrap gap-x-6 gap-y-2 font-semibold">
          <a className="link py-1" href="https://f1-insight-hub.vercel.app">Open F1 Insight Hub</a>
          <a className="link py-1" href="https://f1-insight-hub.vercel.app/methodology">How the model works</a>
          <a className="link py-1" href="https://github.com/patelpratyush/F1-Insight-Hub">F1 Insight Hub’s code</a>
        </p>
      </section>
    </ProjectPage>
  );
}
