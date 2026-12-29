// Counterseal's rule for passing on "refunds from this amount need a manager".
// It only compares rules written as field, operator, number. Anything else has
// to match the original exactly, even when it means the same thing.
export const ORIGINAL = { text: "refund.amount >= 500", from: 500, inclusive: true, comparable: true };

export const RULES = [
  { text: "refund.amount > 300", from: 300, inclusive: false, comparable: true },
  ORIGINAL,
  { text: "refund.amount > 500", from: 500, inclusive: false, comparable: true },
  { text: "refund.amount >= 700", from: 700, inclusive: true, comparable: true },
  { text: "500 <= refund.amount", from: 500, inclusive: true, comparable: false },
];

export function preserves(parent, child) {
  if (child.text === parent.text) return true;
  if (!parent.comparable || !child.comparable) return false;
  return child.from < parent.from || (child.from === parent.from && (child.inclusive || !parent.inclusive));
}
