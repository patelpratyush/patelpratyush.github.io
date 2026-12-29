"use client";

import Link from "next/link";
import { useState } from "react";
import { answering, LINKS, NODES, nextLeader } from "@/lib/cluster";
import { loose } from "@/lib/cord";

const WIDTH = 520;
const HEIGHT = 540;
const AT = { 1: [260, 65], 2: [85, 460], 3: [435, 460] };
const INITIAL = { leader: 1, cut: [false, false, false] };

const middle = ([a, b]) => [(AT[a][0] + AT[b][0]) / 2, (AT[a][1] + AT[b][1]) / 2];
const percent = ([x, y]) => ({ left: `${(x / WIDTH) * 100}%`, top: `${(y / HEIGHT) * 100}%` });

function cord([a, b], cut) {
  return cut
    ? loose(AT[a], AT[b]) + loose(AT[b], AT[a])
    : `M${AT[a].join(" ")}L${AT[b].join(" ")}`;
}

const list = (nodes) => nodes.join(" and ");

function Verdict({ leader, live }) {
  const silent = NODES.filter((n) => !live.includes(n));
  if (!live.length) {
    return (
      <>
        <strong className="font-bold">Nobody answers.</strong> No node can reach another, so none
        of them can tell if it’s out of date.
      </>
    );
  }
  if (!silent.length) {
    return (
      <>
        <strong className="font-bold">All three nodes answer.</strong> Everyone can reach node{" "}
        {leader}, the leader.
      </>
    );
  }
  return (
    <>
      <strong className="font-bold">Node {list(silent)} stops answering.</strong> It can’t reach
      the leader, node {leader}, so its data might be old. Nodes {list(live)} carry on.
    </>
  );
}

export function Faultline() {
  const [{ leader, cut }, setCluster] = useState(INITIAL);
  const live = answering(leader, cut);

  const toggle = (index) =>
    setCluster((prev) => {
      const next = prev.cut.map((c, i) => (i === index ? !c : c));
      return { leader: nextLeader(prev.leader, next), cut: next };
    });

  return (
    <section>
      <div className="wrap grid gap-x-16 gap-y-10 pb-20 pt-10 sm:pb-28 lg:grid-cols-[1fr_1.1fr] lg:items-center">
        <div>
          <h3 className="project-title">Faultline</h3>
          <p className="mt-4 max-w-[30ch] text-xl font-medium leading-snug sm:text-2xl">
            Breaks databases on purpose to see if they still give the right answers.
          </p>
          <div className="mt-6 max-w-[58ch] space-y-4 leading-relaxed">
            <p>
              It runs a real three-node cluster in Docker, cuts the network, kills nodes and drops
              packets. Then it runs the check from the top of this page on everything the clients
              saw.
            </p>
            <p>
              etcd gave no wrong answers in 100 valid runs. NATS gave stale reads at first: by
              default, any copy of the data can answer, even one that’s behind. With that setting
              off, 8 of 10 runs were valid and none had a wrong answer.
            </p>
            <p className="flex flex-wrap gap-x-6 gap-y-2 font-semibold">
              <Link className="link" href="/projects/faultline">The check that checked nothing</Link>
              <a className="link" href="https://github.com/patelpratyush/faultline">Faultline’s code</a>
            </p>
          </div>
        </div>

        <div>
          <p className="mb-4 max-w-[52ch] leading-relaxed">
            Three copies of one database, tied together by the network. Cut a cord.
          </p>
          <div className="cluster">
            <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true">
              {["cluster-shadow", "cluster-edge", "cluster-cord"].map((layer) =>
                LINKS.map((link, i) => <path key={layer + link} d={cord(link, cut[i])} className={layer} />)
              )}
            </svg>
            {NODES.map((node) => (
              <div key={node} className="node" data-silent={!live.includes(node) || undefined} style={percent(AT[node])}>
                <p className="node-name">Node {node}</p>
                <p>
                  {!live.includes(node) ? "Silent" : node === leader ? "Leader" : "Answering"}
                </p>
              </div>
            ))}
            {LINKS.map((link, i) => (
              <button
                key={link}
                type="button"
                className="cut-button"
                style={percent(middle(link))}
                onClick={() => toggle(i)}
                aria-label={`${cut[i] ? "Tie" : "Cut"} the cord between nodes ${list(link)}`}
              >
                {cut[i] ? "Tie" : "Cut"}
              </button>
            ))}
          </div>
          <p aria-live="polite" className="mt-6 min-h-[7rem] max-w-[52ch] text-lg leading-snug sm:min-h-[5.5rem] sm:text-xl">
            <Verdict leader={leader} live={live} />
          </p>
          <p className="max-w-[58ch] leading-relaxed">
            This is a simplified version of etcd’s rule, not a real cluster.
          </p>
        </div>
      </div>
    </section>
  );
}
