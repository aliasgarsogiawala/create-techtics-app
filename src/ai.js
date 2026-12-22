import { MCP_SERVERS, PLUGINS } from "./options.js";

const json = (value) => `${JSON.stringify(value, null, 2)}\n`;

function agentsFile({ plugins, mcp, tailwind, shadcn, pm }, scripts) {
  const stack = ["Next.js App Router", "TypeScript", tailwind && "Tailwind CSS v4", shadcn && "shadcn/ui"].filter(Boolean);
  const lines = [
    "# Project guide for coding agents",
    "",
    `${stack.join(", ")}.`,
    "",
    "## Before you finish a change",
    "",
    ...scripts.map((name) => `- \`${pm} run ${name}\``),
    "",
    "## Code",
    "",
    "- Read the relevant guide in `node_modules/next/dist/docs/` before using a Next.js API.",
    "- Read environment variables through `required()` in `src/lib/env.ts`, and add new ones to `.env.example`.",
    "- Never commit secrets. `.env.local` stays on your machine.",
    "",
    "## Design",
    "",
    "- Theme values live in `src/app/globals.css`. Use those tokens, not one-off colours.",
    "- Avoid the template look: decorative gradients, identical card grids and filler icons.",
    "- Check every page at phone width.",
    "",
    "## Copy",
    "",
    "- Plain, specific sentences. No inflated claims.",
    "- Never invent testimonials, statistics, clients or prices. Ask, or leave a clearly marked gap.",
  ];
  if (plugins.includes("humanizer")) {
    lines.push("- Run user-facing text through the `humanizer` skill before shipping it.");
  }
  if (mcp.includes("figma")) {
    lines.push("", "## Figma", "", "- When given a Figma link, read the design through the Figma MCP server and map it onto the existing tokens and components.");
  }
  return `${lines.join("\n")}\n`;
}

const COMMANDS = {
  "launch-check": `---
description: Check the app is ready to go live
---
Check this project is ready to launch and report what is not. Do not fix anything until asked.

1. Run the lint, typecheck and build scripts.
2. Compare \`.env.example\` with the variables the code reads.
3. Look for placeholder text, "lorem", TODO and the default values in \`src/lib/site.ts\`.
4. Check every route that reads private data verifies the user on the server.
5. Check for secrets in tracked files.
`,
  "seo-audit": `---
description: Audit search and link-preview basics
---
Audit SEO and report findings by page: title, description, one h1, image alt text,
\`sitemap.ts\` coverage of public routes, \`robots.ts\`, the Open Graph image and
\`NEXT_PUBLIC_SITE_URL\`. Do not invent keywords or claims.
`,
};

const HUMANIZE = `---
description: Rewrite user-facing copy so it reads naturally
---
Use the humanizer skill on the user-facing text in $ARGUMENTS (default: every page
under \`src/app\`). Keep the meaning and facts. Show the before and after.
`;

export function aiFiles(choices, scripts) {
  const { plugins, mcp } = choices;
  const docs = choices.extras.includes("agent-docs");
  const files = docs
    ? { "AGENTS.md": agentsFile(choices, scripts), "CLAUDE.md": "@AGENTS.md\n" }
    : {};

  if (mcp.length) {
    files[".mcp.json"] = json({
      mcpServers: Object.fromEntries(
        mcp.map((id) => [id, MCP_SERVERS[id].config]),
      ),
    });
  }

  if (plugins.length) {
    files[".claude/settings.json"] = json({
      extraKnownMarketplaces: Object.fromEntries(
        plugins.map((id) => [PLUGINS[id].marketplace, { source: PLUGINS[id].source }]),
      ),
      enabledPlugins: Object.fromEntries(
        plugins.map((id) => [`${id}@${PLUGINS[id].marketplace}`, true]),
      ),
    });
  }

  for (const [name, body] of Object.entries(docs ? COMMANDS : {})) {
    files[`.claude/commands/${name}.md`] = body;
  }
  if (docs && plugins.includes("humanizer")) {
    files[".claude/commands/humanize.md"] = HUMANIZE;
  }
  return files;
}
