import { ApprovalDemo } from "@/components/approval-demo";
import { ProjectPage } from "@/components/project-page";
import { projectMetadata } from "@/lib/project-metadata";

export const metadata = projectMetadata(
  "Counterseal",
  "An engine that stops AI agents from giving each other more access than they have, and why it refuses when it isn’t sure."
);

export default function Page() {
  return (
    <ProjectPage
      title="Counterseal"
      summary="Keeps AI agents from giving each other more access than they have."
    >
      <section>
        <h2>The problem</h2>
        <p>
          One AI agent hands part of its work to another, along with some of its permissions. Then
          that one hands work to a third. Nobody should come out of that with more access than the
          agent that started it.
        </p>
        <p>
          Counterseal signs every handoff and compares it with the one before. Extra permissions,
          new resources, a later expiry date or a weaker approval rule all get it refused.
        </p>
      </section>

      <section>
        <h2>The hard decision</h2>
        <p>
          Figuring out how much flexibility to give agents when they pass permissions on. Lists are
          easy: a permission is either on the list or it isn’t. Rules are harder, because a small
          change in one can give the next agent more authority than the first one had.
        </p>
        <p>
          So the engine has to prove that the new rule is at least as strict as the old one. If it
          can’t, it refuses.
        </p>
      </section>

      <ApprovalDemo />

      <p className="pull">
        I’d rather reject a valid delegation than silently allow a privilege escalation.
      </p>

      <section>
        <h2>What that costs</h2>
        <p>
          The last rule in that list is the price. It’s a perfectly good rule, just written
          backwards, and it still gets refused. The engine only compares simple rules: one field,
          one whole number, the same direction.
        </p>
        <p>
          For anything more complicated, you keep the original rule and add yours next to it. The
          engine never tries a few sample amounts and guesses from those.
        </p>
      </section>

      <section>
        <h2>What I’d do differently</h2>
        <p>
          I’d spend more time upfront deciding how these rules should behave at the edges, like the
          refund of exactly $500.
        </p>
        <p>
          I’d also write property-based tests earlier. Those try lots of generated rules instead of
          the few I’d think of, so they can catch a change that looks harmless but gives an agent
          more permissions.
        </p>
        <p className="flex flex-wrap gap-x-6 gap-y-2 font-semibold">
          <a className="link py-1" href="https://github.com/patelpratyush/Counterseal">Counterseal’s code</a>
          <a className="link py-1" href="https://github.com/patelpratyush/Counterseal/blob/main/docs/design/policy-engine.md">How the engine compares rules</a>
        </p>
      </section>
    </ProjectPage>
  );
}
