const path = require("node:path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
const resolve = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, name, platform) => {
  const previewComponent = name === "@/components/PrivateLogin" ||
    (name === "./PrivateLogin" && context.originModulePath === path.join(__dirname, "components/JournalPrivacy.tsx"));
  if (previewComponent && (platform !== "web" || process.env.EXPO_PUBLIC_PRIVATE_LOGIN_PILOT !== "enabled")) {
    return { type: "sourceFile", filePath: path.join(__dirname, "components/PrivateLoginDisabled.tsx") };
  }
  return (resolve ?? context.resolveRequest)(context, name, platform);
};
module.exports = config;
