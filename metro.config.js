const path = require("node:path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
// Give the production web minifier a second pass to fold code exposed by the first.
if (process.env.BST_WEB_EXPORT === "1") {
  config.transformer.minifierConfig.compress.passes = 2;
  // Use Metro's compact import transform only for exported web bundles.
  const options = config.transformer.getTransformOptions;
  config.transformer.getTransformOptions = async (...args) => {
    const result = await options(...args);
    result.transform.experimentalImportSupport = true;
    return result;
  };
}
const resolve = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, name, platform) => {
  if (platform === "web" && process.env.BST_WEB_EXPORT === "1") {
    if (["convex/react", "convex/server", "@convex-dev/auth/react"].includes(name)) {
      return { type: "sourceFile", filePath: path.join(__dirname, "web-export-assets/cloud.js") };
    }
    if (name === "@/data/studyEditor") {
      return { type: "sourceFile", filePath: path.join(__dirname, "web-export-assets/editor.js") };
    }
    if (name === "@/data/webMedia") {
      return { type: "sourceFile", filePath: path.join(__dirname, "web-export-assets/media.js") };
    }
    if (name === "@expo/vector-icons/Ionicons") {
      return { type: "sourceFile", filePath: path.join(__dirname, "components/WebIonicons.js") };
    }
    if (name === "@/data/bibleReadingPlans") {
      return { type: "sourceFile", filePath: path.join(__dirname, "data/exportedReadingPlans.ts") };
    }
    if (name === "@serenity-kit/opaque" && process.env.EXPO_PUBLIC_PRIVATE_LOGIN_PILOT === "enabled") {
      return { type: "sourceFile", filePath: path.join(__dirname, "web-export-assets/opaque.js") };
    }
  }
  const previewComponent = name === "@/components/PrivateLogin" ||
    (name === "./PrivateLogin" && context.originModulePath === path.join(__dirname, "components/JournalPrivacy.tsx"));
  if (previewComponent && (platform !== "web" || process.env.EXPO_PUBLIC_PRIVATE_LOGIN_PILOT !== "enabled")) {
    return { type: "sourceFile", filePath: path.join(__dirname, "components/PrivateLoginDisabled.tsx") };
  }
  return (resolve ?? context.resolveRequest)(context, name, platform);
};
module.exports = config;
