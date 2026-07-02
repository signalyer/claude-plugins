# claude-plugins

Signal Layer's internal Claude Code plugin marketplace.

## Repo layout

```
.claude-plugin/marketplace.json     # marketplace manifest (what Claude Code reads)
scripts/validate-marketplace.mjs    # CI validator — checks schema + private-repo-safe sources
.github/workflows/validate.yml      # runs the validator on every PR
plugins/
  claude-md-management/
    .claude-plugin/plugin.json
    commands/audit-claude-md.md
    skills/claude-md-audit/SKILL.md
```

## Publishing this repo (one-time)

1. **Push to GitHub.** From this directory:

   ```bash
   git init
   git add .
   git commit -m "Initial marketplace scaffold"
   git branch -M main
   git remote add origin https://github.com/signalyer/claude-plugins.git
   git push -u origin main
   ```

2. **Confirm CI is green** on the resulting commit/PR — this means the validator ran and passed.

3. **Keep the repo private** unless you intend it to be public. Private is
   fine and is what the validator's relative-path rule is designed for.

## Team setup (what to send them)

```bash
# One-time: register this marketplace
/plugin marketplace add signalyer/claude-plugins

# Install the plugin
/plugin install claude-md-management@claude-plugins

# Official Anthropic plugins need no marketplace add — already built in
/plugin install <plugin-name>@claude-plugins-official
```

Useful follow-ups:

```bash
/plugin marketplace list      # see registered marketplaces
/plugin marketplace update    # pull latest changes from this repo
/reload-plugins                # activate a newly installed plugin without restarting
```

## Adding a new plugin

1. Create `plugins/<your-plugin-name>/.claude-plugin/plugin.json`.
2. Add an entry to `.claude-plugin/marketplace.json` with `"source": "./plugins/<your-plugin-name>"`.
3. Run `node scripts/validate-marketplace.mjs` locally before pushing.
4. Open a PR — CI will re-validate.

## Before you scale this

- **Don't blanket auto-install.** A plugin bundling a local MCP server runs
  with full user permissions — that's a real supply-chain surface. Auto-install
  your own audited plugins; leave third-party or experimental ones as
  "available" so installing them is a conscious act.
- **This validator checks integrity, not security.** It confirms manifests
  are well-formed and sources won't silently fail on private sync. It does
  not inspect what hooks or MCP servers actually *do*. A natural next step,
  given `claude-md-audit` already touches repo content, is a second CI stage
  that scans plugin hooks/commands for obvious exfiltration patterns before
  merge.

## Outstanding items — confirm before publishing

- `owner.email` in `marketplace.json` and `author.email` in
  `plugins/claude-md-management/.claude-plugin/plugin.json` are set to
  `team@signallayer.ai` as a placeholder. This is what shows to anyone
  Browse the catalog — confirm it's the address you want public.
- `license` in `plugin.json` is `UNLICENSED` as a placeholder.
- `commands/audit-claude-md.md` and `skills/claude-md-audit/SKILL.md` are
  stub content, not your real plugin logic. Replace with your actual
  `claude-md-management` implementation before this is useful to your team.
