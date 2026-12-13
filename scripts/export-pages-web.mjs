import { spawnSync } from "node:child_process";

// Include the web client on the live site and pilot preview. Convex restricts
// enrolment and private authentication to the designated admin user.
const env = { ...process.env };
if (env.CF_PAGES === "1" && ["main", "codex/private-login-device-test"].includes(env.CF_PAGES_BRANCH)) {
  env.EXPO_PUBLIC_PRIVATE_LOGIN_PILOT = "enabled";
}
const result = spawnSync(process.execPath, [process.env.npm_execpath, "run", "web:export:assets"], { env, stdio: "inherit" });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
