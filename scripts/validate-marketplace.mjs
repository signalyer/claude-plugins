#!/usr/bin/env node
/**
 * Validates .claude-plugin/marketplace.json for this repo.
 *
 * Beyond basic schema checks, this enforces one Signal-Layer-specific rule:
 * plugin sources must be relative paths ("./plugins/...") only.
 *
 * Why: this repo is private. `github`, `url`, and `git-subdir` source types
 * resolve through a separate fetch step during org sync, and that fetch
 * silently fails against private repos without a token configured on the
 * sync side. A relative path resolves from within this repo's own clone,
 * so it always works. Catch this at PR time — a bad source here doesn't
 * error loudly, it just means the plugin quietly disappears for the team
 * the next time the org marketplace re-syncs.
 */

import { readFileSync, existsSync } from "node:fs";
import { join, dirname, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(__dirname, "..");
const manifestPath = join(repoRoot, ".claude-plugin", "marketplace.json");

const errors = [];

function fail(msg) {
  errors.push(msg);
}

if (!existsSync(manifestPath)) {
  console.error(`Missing manifest: ${manifestPath}`);
  process.exit(1);
}

let manifest;
try {
  manifest = JSON.parse(readFileSync(manifestPath, "utf-8"));
} catch (e) {
  console.error(`marketplace.json is not valid JSON: ${e.message}`);
  process.exit(1);
}

if (!manifest.name) fail("Top-level 'name' is required.");
if (!manifest.description) fail("Top-level 'description' is required (helps users understand this marketplace).");
if (!Array.isArray(manifest.plugins) || manifest.plugins.length === 0) {
  fail("'plugins' must be a non-empty array.");
}

const kebabCase = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const seenNames = new Set();

for (const [i, plugin] of (manifest.plugins || []).entries()) {
  const label = plugin.name ? `plugin "${plugin.name}"` : `plugins[${i}]`;

  if (!plugin.name) {
    fail(`${label}: missing 'name'.`);
  } else if (!kebabCase.test(plugin.name)) {
    fail(`${label}: name must be kebab-case (lowercase letters, digits, hyphens only).`);
  } else if (seenNames.has(plugin.name)) {
    fail(`${label}: duplicate plugin name. Each plugin name must be unique in this marketplace.`);
  } else {
    seenNames.add(plugin.name);
  }

  if (!plugin.description) {
    fail(`${label}: missing 'description'.`);
  }

  if (!plugin.source) {
    fail(`${label}: missing 'source'.`);
    continue;
  }

  // --- The org-specific rule: relative-path sources only ---
  if (typeof plugin.source === "object") {
    fail(
      `${label}: source is an object (source type "${plugin.source.source || "unknown"}"). ` +
      `This repo is private — "github", "url", and "git-subdir" sources fetch ` +
      `separately during org sync and fail silently against private repos. ` +
      `Use a relative path instead, e.g. "./plugins/${plugin.name || "your-plugin"}".`
    );
    continue;
  }

  if (typeof plugin.source !== "string" || !plugin.source.startsWith("./")) {
    fail(
      `${label}: source "${plugin.source}" must be a relative path starting with "./" ` +
      `(e.g. "./plugins/${plugin.name || "your-plugin"}").`
    );
    continue;
  }

  const resolvedPath = normalize(join(repoRoot, plugin.source));
  if (!existsSync(resolvedPath)) {
    fail(`${label}: source path "${plugin.source}" does not exist in this repo.`);
    continue;
  }

  const pluginManifestPath = join(resolvedPath, ".claude-plugin", "plugin.json");
  if (!existsSync(pluginManifestPath)) {
    fail(`${label}: no .claude-plugin/plugin.json found at "${plugin.source}".`);
  }
}

if (errors.length > 0) {
  console.error(`\n✖ marketplace.json failed validation (${errors.length} error${errors.length > 1 ? "s" : ""}):\n`);
  for (const e of errors) console.error(`  - ${e}`);
  console.error("");
  process.exit(1);
}

console.log(`✔ marketplace.json valid — ${manifest.plugins.length} plugin(s) checked.`);
