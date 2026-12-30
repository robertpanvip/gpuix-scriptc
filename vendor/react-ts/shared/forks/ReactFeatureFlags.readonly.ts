const ReactFeatureFlags = __EXPERIMENTAL__ ? require("./ReactFeatureFlags.experimental") : require("../ReactFeatureFlags");
module.exports = Object.freeze({
  ...ReactFeatureFlags
});