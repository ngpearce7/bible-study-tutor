import { spawnSync } from "node:child_process";

// Cloudflare builds each branch with the same npm command. Enable the pilot
// only for this device-test branch, before generating assets and running Metro.
const env = { ...process.env };
if (env.CF_PAGES === "1" && env.CF_PAGES_BRANCH === "codex/private-login-device-test") {
  env.EXPO_PUBLIC_PRIVATE_LOGIN_PILOT = "enabled";
}
const result = spawnSync(process.execPath, [process.env.npm_execpath, "run", "web:export:assets"], { env, stdio: "inherit" });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
