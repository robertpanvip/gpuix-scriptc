// @ts-nocheck
const EMPTY: unknown = Object.freeze([]);
const noop: unknown = () => {};
const attribution: unknown = {
  enable: () => noop,
  disable: noop,
  history: () => EMPTY,
  markFlight: noop
};

// The named surface, inert: every fold empty, every query empty, every
// formatter blank. Typed against the real entry's exports so the two cannot
// drift.
const costs: unknown = () => ({
  scopes: [],
  writes: []
});
const feedback: unknown = () => ({
  sources: [],
  interactions: [],
  navigations: [],
  flights: [],
  fallbacks: []
});
const why: unknown = () => [];
const subscriptions: unknown = () => [];
const formatRerun: unknown = () => "";
const formatOrigin: unknown = () => "";

// Prod registers no roots: the graph has no observable size.
const graphSize: unknown = () => ({
  roots: 0,
  owners: 0,
  computations: 0,
  signals: 0,
  edges: 0
});
export { attribution, costs, feedback, formatOrigin, formatRerun, graphSize, subscriptions, why };
