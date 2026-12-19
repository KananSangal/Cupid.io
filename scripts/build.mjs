#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  ROOT,
  normalizeEnvironment,
  resolveConfig,
  generateEnvScript,
} from "./lib/config.mjs";

const STATIC_ENTRIES = ["index.html", "css", "js", "images"];
const ENV_PLACEHOLDER = "<!-- ENV_CONFIG -->";

function parseArgs(argv) {
  const args = { env: undefined, outDir: undefined };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--env") {
      args.env = argv[i + 1];
      i += 1;
    } else if (arg.startsWith("--env=")) {
      args.env = arg.slice("--env=".length);
    } else if (arg === "--out") {
      args.outDir = argv[i + 1];
      i += 1;
    } else if (arg.startsWith("--out=")) {
      args.outDir = arg.slice("--out=".length);
    } else if (arg === "--help" || arg === "-h") {
      console.log("Usage: node scripts/build.mjs [--env development|staging|production] [--out dist]");
      process.exit(0);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return args;
}

function gitCommit(root) {
  try {
    return execFileSync("git", ["rev-parse", "HEAD"], {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "unknown";
  }
}

export function buildSite({
  appEnv,
  env = process.env,
  root = ROOT,
  outDir,
  builtAt = new Date().toISOString(),
} = {}) {
  const environment = normalizeEnvironment(appEnv || env.APP_ENV || "development");
  const config = resolveConfig({ appEnv: environment, env, root });
  const output = path.resolve(root, outDir || "dist");

  if (output === path.resolve(root) || !output.startsWith(path.resolve(root) + path.sep)) {
    throw new Error(`Refusing to build outside the project directory: ${output}`);
  }

  const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  const meta = { version: pkg.version, commit: gitCommit(root), builtAt };

  fs.rmSync(output, { recursive: true, force: true });
  fs.mkdirSync(output, { recursive: true });

  for (const entry of STATIC_ENTRIES) {
    const from = path.join(root, entry);
    if (!fs.existsSync(from)) continue;
    fs.cpSync(from, path.join(output, entry), { recursive: true });
  }

  const indexPath = path.join(output, "index.html");
  const html = fs.readFileSync(indexPath, "utf8");
  if (!html.includes(ENV_PLACEHOLDER)) {
    throw new Error(`index.html is missing the ${ENV_PLACEHOLDER} placeholder.`);
  }
  const injected = html.replace(ENV_PLACEHOLDER, '<script src="js/env.js"></script>');
  fs.writeFileSync(indexPath, injected, "utf8");

  fs.writeFileSync(
    path.join(output, "js", "env.js"),
    generateEnvScript(config, meta),
    "utf8"
  );

  const deployment = {
    environment: config.environment,
    version: meta.version,
    commit: meta.commit,
    builtAt: meta.builtAt,
    siteUrl: config.siteUrl,
  };
  fs.writeFileSync(
    path.join(output, "deployment.json"),
    JSON.stringify(deployment, null, 2) + "\n",
    "utf8"
  );

  return { output, config, meta };
}

const isMain =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  try {
    const args = parseArgs(process.argv.slice(2));
    const { output, config, meta } = buildSite({
      appEnv: args.env,
      outDir: args.outDir,
      env: process.env,
      root: ROOT,
    });
    console.log(`Built ${config.environment} bundle -> ${output}`);
    console.log(`  siteUrl:    ${config.siteUrl}`);
    console.log(`  apiBaseUrl: ${config.apiBaseUrl}`);
    console.log(`  debug:      ${config.debug}`);
    console.log(`  version:    ${meta.version} (${meta.commit.slice(0, 7)})`);
  } catch (error) {
    console.error(`Build failed: ${error.message}`);
    process.exit(1);
  }
}
