// Who can answer in a three-node cluster that keeps one leader, as etcd does.
// Simplified: a node answers only if it reaches the leader directly, and the
// leader only while it reaches at least one other node (two of three).
export const NODES = [1, 2, 3];
export const LINKS = [[1, 2], [1, 3], [2, 3]];

const linked = (cut, a, b) =>
  LINKS.some((link, i) => !cut[i] && link.includes(a) && link.includes(b));
const peers = (cut, node) => NODES.filter((n) => n !== node && linked(cut, node, n));

// A leader keeps its job while it reaches someone; otherwise a connected pair elects one.
export function nextLeader(leader, cut) {
  if (leader && peers(cut, leader).length) return leader;
  return NODES.find((n) => peers(cut, n).length) ?? null;
}

export const answering = (leader, cut) =>
  leader ? NODES.filter((n) => n === leader || linked(cut, leader, n)) : [];
