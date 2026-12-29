"use client";

import Link from "next/link";
import { useState } from "react";
import { checkHandoffs } from "@/lib/handoff";

const REPO = "https://github.com/patelpratyush/Counterseal";

// Agents and permissions from the refund demo in the Counterseal repo.
const PERMISSIONS = ["orders.read", "refunds.create", "email.send", "payments.export"];
const INITIAL = [
  { name: "Support", permissions: ["orders.read", "refunds.create", "email.send"] },
  { name: "Billing", permissions: ["refunds.create", "email.send"] },
  { name: "Notification", permissions: ["email.send"] },
];

// Rows are a fixed height in CSS, so a strand can start level with its permission.
const HEAD = 64;
const ROW = 48;
const MID = HEAD + ROW * 2;
const rowY = (permission) => HEAD + ROW * (PERMISSIONS.indexOf(permission) + 0.5);
const spread = (i, count) => (i - (count - 1) / 2) * 6;

function across(permission, i, count, allowed) {
  const y = rowY(permission);
  const c = MID + spread(i, count);
  const start = `M-4 ${y}C34 ${y} 34 ${c} 62 ${c}`;
  return allowed
    ? `${start}L88 ${c}C116 ${c} 116 ${y} 154 ${y}`
    : `${start}L76 ${c}C${92 + i * 6} ${c} ${88 + i * 6} ${c + 26} ${84 + i * 7} ${MID + 62 + i * 5}`;
}

function down(permission, i, count, allowed) {
  const x = 48 + spread(i, count);
  return allowed ? `M${x} -4V100` : `M${x} -4V46C${x} 66 ${x + 12} 72 ${x + 34 + i * 4} ${72 - i * 5}`;
}

function Strands({ handoff, path, className, viewBox, ring }) {
  const { passed, allowed } = handoff;
  const paths = passed.map((p, i) => path(p, i, passed.length, allowed));
  return (
    <svg className={className} viewBox={viewBox} aria-hidden="true">
      {paths.map((d) => <path key={d} d={d} className="strand-shadow" />)}
      {paths.map((d) => <path key={d} d={d} className="strand-edge" />)}
      {paths.map((d) => <path key={d} d={d} className="strand" />)}
      {ring(passed.length * 6 + 14)}
    </svg>
  );
}

function sentence({ giver, name, extra, allowed }, previous) {
  if (allowed) return null;
  if (previous && !previous.allowed) return `${name} gets nothing either.`;
  return `${name} asked for ${extra.join(" and ")}, which ${giver} doesn’t have.`;
}

export function Counterseal() {
  const [agents, setAgents] = useState(INITIAL);
  const handoffs = checkHandoffs(agents);
  const refusals = handoffs.map((h, i) => sentence(h, handoffs[i - 1])).filter(Boolean);

  const toggle = (name, permission) =>
    setAgents((prev) =>
      prev.map((agent) =>
        agent.name !== name
          ? agent
          : {
              ...agent,
              permissions: PERMISSIONS.filter((p) =>
                p === permission ? !agent.permissions.includes(p) : agent.permissions.includes(p)
              ),
            }
      )
    );

  return (
    <section id="projects">
      <div className="wrap pb-20 pt-10 sm:pb-28">
        <h2 className="text-xl font-bold">Projects</h2>
        <div className="mt-6 grid gap-x-16 gap-y-5 lg:grid-cols-[1.25fr_1fr] lg:items-end">
          <div>
            <h3 className="project-title">Counterseal</h3>
            <p className="mt-4 max-w-[34ch] text-xl font-medium leading-snug sm:text-2xl">
              Keeps AI agents from giving each other more access than they have.
            </p>
          </div>
          <p className="max-w-[58ch] leading-relaxed">
            One agent hands work to the next, and permissions can only shrink on the way. Try to
            give an agent something the one before it doesn’t have.
          </p>
        </div>

        <div className="chain">
          {agents.map((agent, i) => {
            const handoff = handoffs[i - 1];
            return (
              <div key={agent.name} className="contents">
                {handoff && (
                  <div className="gap">
                    <Strands
                      handoff={handoff}
                      path={across}
                      className="gap-across"
                      viewBox="0 0 150 272"
                      ring={(size) => (
                        <rect x="70" y={MID - size / 2} width="10" height={size} rx="5" className="ring" />
                      )}
                    />
                    <Strands
                      handoff={handoff}
                      path={down}
                      className="gap-down"
                      viewBox="0 0 110 96"
                      ring={(size) => (
                        <rect x={48 - size / 2} y="36" width={size} height="10" rx="5" className="ring" />
                      )}
                    />
                  </div>
                )}
                <fieldset className="agent" data-refused={(handoff && !handoff.allowed) || undefined}>
                  <legend className="sr-only">{agent.name} agent’s permissions</legend>
                  <p className="agent-name" aria-hidden="true">{agent.name}</p>
                  {PERMISSIONS.map((permission) => {
                    const checked = agent.permissions.includes(permission);
                    // The first agent's permissions are given, so they are shown, not editable.
                    if (i === 0) {
                      return (
                        <p key={permission} className="permission">
                          <svg viewBox="0 0 22 22" className="mark" aria-hidden="true">
                            <path d={checked ? "M4 11.5L9 16.5L18 6" : "M5 5L17 17M17 5L5 17"} />
                          </svg>
                          <span>
                            <span className="sr-only">{checked ? "Has " : "Doesn’t have "}</span>
                            {permission}
                          </span>
                        </p>
                      );
                    }
                    return (
                      <label
                        key={permission}
                        className="permission"
                        data-extra={handoff?.extra.includes(permission) || undefined}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggle(agent.name, permission)}
                        />
                        <span>{permission}</span>
                      </label>
                    );
                  })}
                </fieldset>
              </div>
            );
          })}
        </div>

        <div className="mt-14 flex min-h-[7rem] flex-wrap items-start justify-between gap-x-12 gap-y-4 sm:min-h-[4rem]">
          <p aria-live="polite" className="max-w-[60ch] text-lg leading-snug sm:text-xl">
            <strong className="font-bold">
              {refusals.length ? "Handoff refused. " : "Both handoffs allowed. "}
            </strong>
            {refusals.length ? refusals.join(" ") : "Nobody has more than the agent before them."}
          </p>
          {refusals.length > 0 && (
            <button type="button" className="stage-button" onClick={() => setAgents(INITIAL)}>
              Put it back
            </button>
          )}
        </div>

        <div className="mt-10 max-w-[66ch] space-y-4 leading-relaxed">
          <p>
            The real check is a Go engine. It signs every handoff and also refuses one that reaches
            new resources or loosens the approval rules. Around it there’s an API on PostgreSQL, a
            gateway for MCP tools, a Spring Boot workflow, and a Next.js dashboard where a person
            approves tool calls and looks back at what happened.
          </p>
          <p>
            These agents and permissions come from the repo’s refund demo. This page only copies the
            permission rule.
          </p>
          <p className="flex flex-wrap gap-x-6 gap-y-2 font-semibold">
            <Link className="link" href="/projects/counterseal">Why it refuses when it isn’t sure</Link>
            <a className="link" href={REPO}>Counterseal’s code</a>
          </p>
        </div>
      </div>
    </section>
  );
}
