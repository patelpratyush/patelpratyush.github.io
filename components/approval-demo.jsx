"use client";

import { useState } from "react";
import { ORIGINAL, preserves, RULES } from "@/lib/approval";

const MAX = 1000;
const WHY = [
  "It asks for a manager sooner than the original did, so nothing slips through.",
  "Nothing changed.",
  "A refund of exactly $500 would no longer need a manager.",
  "Refunds from $500 up to $700 would no longer need a manager.",
  "It means the same as the original. The engine can’t prove that, so it says no.",
];

const at = (amount) => `${(amount / MAX) * 100}%`;

function Reach({ label, rule }) {
  return (
    <div className="reach">
      <p>{label}</p>
      <div className="reach-line">
        {rule.from > ORIGINAL.from && (
          <span className="reach-gap" style={{ left: at(ORIGINAL.from), right: at(MAX - rule.from) }} />
        )}
        <span className="reach-cord" style={{ left: at(rule.from) }} />
        <span className="reach-end" data-open={!rule.inclusive || undefined} style={{ left: at(rule.from) }} />
      </div>
    </div>
  );
}

export function ApprovalDemo() {
  const [picked, setPicked] = useState(2);
  const rule = RULES[picked];
  const allowed = preserves(ORIGINAL, rule);

  return (
    <div className="ping-demo">
      <fieldset className="min-w-0">
        <legend className="max-w-[46ch]">
          Support’s rule is <code>{ORIGINAL.text}</code>: refunds of $500 or more need a manager.
          Pick the rule Billing gets.
        </legend>
        <div className="mt-4">
          {RULES.map((option, i) => (
            <label key={option.text} className="permission">
              <input type="radio" name="rule" checked={i === picked} onChange={() => setPicked(i)} />
              <code>{option.text}</code>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="self-center">
        <div aria-hidden="true">
          <Reach label="Support: a manager approves these" rule={ORIGINAL} />
          <Reach label="Billing: a manager approves these" rule={rule} />
          <div className="reach-scale">
            {[0, 300, 500, 700].map((amount) => (
              <span key={amount} style={{ left: at(amount) }}>${amount}</span>
            ))}
          </div>
        </div>
        <div aria-live="polite" className="mt-8 min-h-[7.5rem]">
          <p className="ping-verdict">{allowed ? "Allowed." : "Refused."}</p>
          <p className="mt-2 max-w-[46ch]">{WHY[picked]}</p>
        </div>
      </div>
    </div>
  );
}
