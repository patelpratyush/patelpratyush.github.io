import { PingDemo } from "@/components/ping-demo";
import { ProjectPage } from "@/components/project-page";
import { projectMetadata } from "@/lib/project-metadata";

export const metadata = projectMetadata(
  "Faultline",
  "A tool that breaks databases on purpose, and the check I trusted that wasn’t checking anything."
);

const CHECK = `if exitCode(err) != 1 || !strings.Contains(out, "100% packet loss") {
	return fmt.Errorf("partition probe failed to execute: %w", err)
}`;

export default function Page() {
  return (
    <ProjectPage
      title="Faultline"
      summary="Breaks databases on purpose to see if they still give the right answers."
    >
      <section>
        <h2>The problem</h2>
        <p>
          Some databases keep copies of your data on several machines and promise it will look like
          there’s only one. That’s easy to promise while everything works. I wanted to see what
          happens when the network drops or a machine dies halfway through.
        </p>
        <p>
          Faultline starts a three-node cluster in Docker, has several clients read and write at once,
          and breaks something. Then it searches for one order of events that explains every answer
          the clients got. If there isn’t one, the database gave a wrong answer.
        </p>
      </section>

      <section>
        <h2>What broke: my own check</h2>
        <p>
          When Faultline cuts the network, it also has to prove the network is really cut. Otherwise a
          good result means nothing. So I had one node ping another, and if the ping failed, the cut
          was real.
        </p>
        <p>
          Every check passed, so I thought it was working. It took me a while to realize the ping
          command itself was failing, because it wasn’t installed. My code treated any failure as
          proof that the network was down. It even said the network was cut after it had been
          reconnected.
        </p>
      </section>
      <PingDemo />
      <p className="pull">
        I had built a verification step that gave me complete confidence without actually verifying
        anything.
      </p>
      <section>
        <h2>The fix</h2>
        <p>
          Now ping has to run and report that every packet was lost. Anything else, like a missing
          command or a stopped container, is an error. Faultline also checks that the nodes can reach
          each other before the cut and again after it.
        </p>
        <pre tabIndex={0} aria-label="The check in Go"><code>{CHECK}</code></pre>
      </section>

      <section>
        <h2>What counts as a result</h2>
        <p>
          A run only counts if the fault really happened, the clients were working while it did, and
          the search finished. Running out of time is recorded as “don’t know”, not as a pass. Runs
          that don’t count stay in the report.
        </p>
        <p>
          On etcd, 100 of 102 attempts counted and none had a wrong answer. I had cancelled the other
          two. On NATS, 8 of 10 counted, also with no wrong answers, after I turned off a default
          setting that lets any copy answer a read, even one that’s behind.
        </p>
        <p>
          That isn’t proof that either one has no bugs. It’s what happened under these faults, on one
          machine.
        </p>
      </section>

      <section>
        <h2>What I’d do differently</h2>
        <p>
          I’d make sure every fault could be independently verified from day one, including checking
          that the tools doing the verifying actually work.
        </p>
        <p>
          I’d also build automatic cleanup and recovery before adding more ways to break things. One
          failed cleanup left a cluster broken for several days before I worked out why.
        </p>
        <p className="flex flex-wrap gap-x-6 gap-y-2 font-semibold">
          <a className="link py-1" href="https://github.com/patelpratyush/faultline">Faultline’s code</a>
          <a className="link py-1" href="https://github.com/patelpratyush/faultline/blob/main/docs/findings-100-runs.md">Results from the etcd runs</a>
        </p>
      </section>
    </ProjectPage>
  );
}
