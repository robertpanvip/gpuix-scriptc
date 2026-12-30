const ReactFeatureFlags = false ? require("./ReactFeatureFlags.experimental") : require("../ReactFeatureFlags");
module.exports = Object.freeze({
  ...ReactFeatureFlags
});