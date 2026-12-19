import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  ROOT,
  normalizeEnvironment,
  resolveConfig,
  generateEnvScript,
} from "../scripts/lib/config.mjs";
import { buildSite } from "../scripts/build.mjs";
import { scanText, scanRepo, isForbiddenEnvFile } from "../scripts/check-secrets.mjs";

test("normalizes environment aliases and rejects unknown names", () => {
  assert.equal(normalizeEnvironment("dev"), "development");
  assert.equal(normalizeEnvironment("PROD"), "production");
  assert.equal(normalizeEnvironment("staging"), "staging");
  assert.throws(() => normalizeEnvironment("qa"), /Unknown environment/);
});

test("development defaults and public env overrides", () => {
  const config = resolveConfig({
    appEnv: "development",
    env: {
      PUBLIC_API_BASE_URL: "http://localhost:4000",
      PUBLIC_DEBUG: "false",
      SECRET_API_KEY: "never-exposed",
    },
    useDotEnvFiles: false,
  });
  assert.equal(config.environment, "development");
  assert.equal(config.apiBaseUrl, "http://localhost:4000");
  assert.equal(config.debug, false);
  assert.equal("SECRET_API_KEY" in config, false);
});

test("production validates https, non-localhost and debug off", () => {
  assert.throws(
    () => resolveConfig({ appEnv: "production", env: { PUBLIC_SITE_URL: "http://cupid.example" }, useDotEnvFiles: false }),
    /https/
  );
  assert.throws(
    () => resolveConfig({ appEnv: "production", env: { PUBLIC_API_BASE_URL: "https://localhost:3000" }, useDotEnvFiles: false }),
    /localhost/
  );
  assert.throws(
    () => resolveConfig({ appEnv: "production", env: { PUBLIC_DEBUG: "true" }, useDotEnvFiles: false }),
    /debug disabled/
  );

  const config = resolveConfig({
    appEnv: "production",
    env: { PUBLIC_SITE_URL: "https://cupid.example.org/" },
    useDotEnvFiles: false,
  });
  assert.equal(config.siteUrl, "https://cupid.example.org");
  assert.equal(config.debug, false);
});

test("env script ignores non-public process variables", () => {
  const config = resolveConfig({
    appEnv: "staging",
    env: { SECRET_DEPLOY_TOKEN: "do-not-inject", PUBLIC_SITE_URL: "https://staging.cupid.example" },
    useDotEnvFiles: false,
  });
  const script = generateEnvScript(config, { version: "1.0.0", commit: "abc1234" });
  assert.match(script, /staging\.cupid\.example/);
  assert.equal(script.includes("do-not-inject"), false);
  assert.equal(script.includes("SECRET_DEPLOY_TOKEN"), false);
});

test("build injects env script and excludes secrets", () => {
  const outDir = `.tmp-build-test-${process.pid}`;
  try {
    const { output } = buildSite({
      appEnv: "staging",
      env: {
        PUBLIC_API_BASE_URL: "https://api-staging.cupid.example",
        SECRET_SMOKE_VALUE: "must-not-appear-in-bundle",
      },
      root: ROOT,
      outDir,
    });
    const html = fs.readFileSync(path.join(output, "index.html"), "utf8");
    const envScript = fs.readFileSync(path.join(output, "js", "env.js"), "utf8");
    assert.match(html, /<script src="js\/env\.js"><\/script>\s*<script src="js\/runtime-config\.js">/);
    assert.doesNotMatch(html, /<!-- ENV_CONFIG -->/);
    assert.match(envScript, /"environment": "staging"/);
    assert.equal(envScript.includes("must-not-appear-in-bundle"), false);
    const deployment = JSON.parse(fs.readFileSync(path.join(output, "deployment.json"), "utf8"));
    assert.equal(deployment.environment, "staging");
    assert.equal("debug" in deployment, false);
  } finally {
    fs.rmSync(path.join(ROOT, outDir), { recursive: true, force: true });
  }
});

test("secret scanner detects tokens and credential literals", () => {
  const fakeGithub = "ghp" + "_" + "a".repeat(36);
  const fakeKeyHeader = ["-----BEGIN", "RSA PRIVATE KEY-----"].join(" ");
  const fakeValue = ["super", "secret", "value", "123"].join("-");
  const findings = scanText(
    [
      `const token = "${fakeGithub}";`,
      fakeKeyHeader,
      `const api_key = "${fakeValue}";`,
      'const password = "changeme";',
      'const example = addEventListener("click", handler);',
    ].join("\n"),
    "sample.js"
  );
  const messages = findings.map((f) => `${f.line}:${f.message}`);
  assert.ok(messages.some((m) => m.startsWith("1:") && m.includes("GitHub token")));
  assert.ok(messages.some((m) => m.startsWith("2:") && m.includes("private key")));
  assert.ok(messages.some((m) => m.startsWith("3:") && m.includes("hardcoded credential")));
  assert.equal(messages.some((m) => m.startsWith("4:")), false);
  assert.equal(messages.some((m) => m.startsWith("5:")), false);
});

test("environment files other than .env.example are rejected", () => {
  assert.equal(isForbiddenEnvFile(".env"), true);
  assert.equal(isForbiddenEnvFile(".env.production"), true);
  assert.equal(isForbiddenEnvFile(".env.example"), false);
  assert.equal(isForbiddenEnvFile("config/environments.json"), false);
});

test("repository contains no secrets", () => {
  assert.deepEqual(scanRepo(ROOT), []);
});
