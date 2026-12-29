// Counterseal's core rule: an agent can only be given what the agent before it
// holds. A refused handoff issues nothing, so everything after it has nothing
// to pass on. Expects agents in order, the first one's permissions given.
export function checkHandoffs(agents) {
  let held = agents[0].permissions;
  let giver = agents[0].name;
  return agents.slice(1).map(({ name, permissions }) => {
    const extra = permissions.filter((p) => !held.includes(p));
    const result = {
      giver,
      name,
      passed: permissions.filter((p) => held.includes(p)),
      extra,
      allowed: extra.length === 0,
    };
    held = result.allowed ? permissions : [];
    giver = name;
    return result;
  });
}
