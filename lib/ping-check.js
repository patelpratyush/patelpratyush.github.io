// Faultline's first partition check and its replacement, given what is true.
const ping = ({ cut, installed }) => (!installed ? "missing" : cut ? "lost" : "replied");

// Any failure counted as proof.
export const firstCheck = (world) => (ping(world) === "replied" ? "connected" : "cut");

// Only a ping that ran and lost every packet counts.
export const currentCheck = (world) =>
  ({ missing: "error", lost: "cut", replied: "connected" })[ping(world)];
