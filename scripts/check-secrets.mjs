#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { ROOT } from "./lib/config.mjs";

const SELF = fileURLToPath(import.meta.url);
const SKIP_DIRS = new Set([".git", "node_modules", "dist", "coverage"]);
const SKIP_EXTENSIONS = new Set([
  ".jpg", ".jpeg", ".png", ".gif", ".webp", ".ico", ".svg",
  ".woff", ".woff2", ".ttf", ".eot", ".pdf", ".zip", ".mp4", ".webm",
]);
const MAX_FILE_BYTES = 1024 * 1024;

// Patterns are assembled at runtime so this scanner never flags itself.
const SECRET_PATTERNS = [
  {
    name: "private key",
    regex: new RegExp("-----BEGIN " + "(?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY-----"),
  },
  {
    name: "GitHub token",
    regex: new RegExp("\\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36,}\\b"),
  },
  {
    name: "GitHub fine-grained token",
    regex: new RegExp("\\bgithub_pat_[A-Za-z0-9_]{22,}\\b"),
  },
  {
    name: "AWS access key",
    regex: new RegExp("\\b(?:AKIA|ASIA)[0-9A-Z]{16}\\b"),
  },
  {
    name: "Slack token",
    regex: new RegExp("\\bxox[baprs]-[A-Za-z0-9-]{10,}\\b"),
  },
  {
    name: "Google API key",
    regex: new RegExp("\\bAIza[0-9A-Za-z_-]{35}\\b"),
  },
  {
    name: "Stripe live key",
    regex: new RegExp("\\bsk_live_[0-9a-zA-Z]{16,}\\b"),
  },
  {
    name: "hardcoded credential",
    regex: new RegExp(
      "\\b(?:api[_-]?key|secret(?:[_-]?key)?|password|passwd|auth[_-]?token|access[_-]?token|private[_-]?key|token)\\b\\s*[:=]\\s*[\"']([^\"'\\s]{8,})[\"']",
      "i"
    ),
  },
];

function isPlaceholder(value) {
  const lower = value.toLowerCase();
  return (
    value.startsWith("$") ||
    value.startsWith("<") ||
    /^(?:your|replace|change|example|placeholder|dummy|test|xxx)/.test(lower) ||
    lower.includes("placeholder") ||
    lower.includes("example")
  );
}

export function scanText(text, file = "<text>") {
  const findings = [];
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    for (const { name, regex } of SECRET_PATTERNS) {
      const match = regex.exec(line);
      if (!match) continue;
      const candidate = match[1] !== undefined ? match[1] : match[0];
      if (match[1] !== undefined && isPlaceholder(candidate)) continue;
      findings.push({
        file,
        line: i + 1,
        message: `possible ${name}`,
      });
    }
  }
  return findings;
}

export function isForbiddenEnvFile(file) {
  const base = path.basename(file);
  return (base === ".env" || base.startsWith(".env.")) && base !== ".env.example";
}

function listCandidateFiles(root) {
  let files = [];
  try {
    const out = execFileSync(
      "git",
      ["ls-files", "-z", "-c", "-o", "--exclude-standard"],
      { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }
    );
    files = out.split("\0").filter(Boolean);
  } catch {
    const walk = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.isDirectory()) {
          if (!SKIP_DIRS.has(entry.name)) walk(path.join(dir, entry.name));
        } else {
          files.push(path.relative(root, path.join(dir, entry.name)));
        }
      }
    };
    walk(root);
  }
  return files;
}

export function scanRepo(root = ROOT) {
  const findings = [];
  for (const rel of listCandidateFiles(root)) {
    const relPosix = rel.split(path.sep).join("/");
    if (SKIP_DIRS.has(relPosix.split("/")[0])) continue;
    if (SKIP_EXTENSIONS.has(path.extname(rel).toLowerCase())) continue;
    const abs = path.join(root, rel);
    if (!fs.existsSync(abs)) continue;
    const stat = fs.statSync(abs);
    if (!stat.isFile() || stat.size > MAX_FILE_BYTES) continue;

    if (isForbiddenEnvFile(rel)) {
      findings.push({
        file: relPosix,
        line: 1,
        message: "environment file must not be committed (use .env.example)",
      });
      continue;
    }
    if (path.resolve(abs) === path.resolve(SELF)) continue;
    const text = fs.readFileSync(abs, "utf8");
    findings.push(...scanText(text, relPosix));
  }
  return findings;
}

const isMain =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  const rootIndex = process.argv.indexOf("--root");
  const root = rootIndex !== -1 ? path.resolve(process.argv[rootIndex + 1]) : ROOT;
  const findings = scanRepo(root);
  if (findings.length > 0) {
    console.error("Secret scan failed:");
    for (const f of findings) {
      console.error(`  ${f.file}:${f.line} — ${f.message}`);
    }
    process.exit(1);
  }
  console.log("Secret scan passed: no secrets or environment files found.");
}
