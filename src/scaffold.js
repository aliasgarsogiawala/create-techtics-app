import { randomBytes } from "node:crypto";
import { cp, mkdir, readdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { aiFiles } from "./ai.js";
import { authFeatures, oauthSetup } from "./auth.js";
import {
  AUTHS,
  authsFor,
  DATABASES,
  EMAILS,
  EXTRAS,
  LINTERS,
  MCP_SERVERS,
  OAUTH,
  PACKAGE_MANAGERS,
  PLUGINS,
  PNPM_BUILDS,
  SKIP,
} from "./options.js";

const TEMPLATES = fileURLToPath(new URL("../templates", import.meta.url));
const NEXT = "^16.5.3";

const BASE_PACKAGE = {
  version: "0.1.0",
  private: true,
  type: "module",
  scripts: {
    dev: "next dev",
    build: "next build",
    start: "next start",
    typecheck: "next typegen && tsc --noEmit",
  },
  dependencies: {
    next: NEXT,
    react: "^19.3.0",
    "react-dom": "^19.3.0",
    "server-only": "^0.0.1",
  },
  devDependencies: {
    "@types/node": "^22.0.0",
    "@types/react": "^19.3.0",
    "@types/react-dom": "^19.3.0",
    typescript: "^5.9.0",
  },
  engines: { node: ">=22.12" },
};

const ciSetup = {
  pnpm: (pinned) =>
    `      - uses: pnpm/action-setup@v4
${pinned ? "" : "        with:\n          version: 10\n"}      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: pnpm install --no-frozen-lockfile`,
  npm: () => `      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm install`,
  yarn: () => `      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: corepack enable
      - run: yarn install`,
  bun: () => `      - uses: oven-sh/setup-bun@v2
      - run: bun install`,
};

const ciWorkflow = (scripts, pm, pinned) => `name: CI
on:
  push:
    branches: [main]
  pull_request:
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
${ciSetup[pm](pinned)}
${scripts.map((script) => `      - run: ${pm} run ${script}\n`).join("")}`;

export function validateName(name) {
  if (!name) return "Enter a project name";
  if (name.length > 214 || !/^[a-z0-9][a-z0-9._-]*$/.test(name)) {
    return "Use lowercase letters, numbers, dashes, dots or underscores";
  }
}

export function validateChoices(choices) {
  const { plugins, mcp, database, auth, oauth, email, tailwind, shadcn, linter, extras, pm } = choices;
  if (!PACKAGE_MANAGERS.includes(pm)) {
    throw new Error(`Unknown package manager "${pm}". Options: ${PACKAGE_MANAGERS.join(", ")}`);
  }
  const unknown = (kind, value, table) => {
    if (!Object.hasOwn(table, value)) {
      throw new Error(`Unknown ${kind} "${value}". Options: ${Object.keys(table).join(", ")}`);
    }
  };
  for (const id of plugins) unknown("plugin", id, PLUGINS);
  for (const id of mcp) unknown("MCP server", id, MCP_SERVERS);
  for (const id of extras) unknown("extra", id, EXTRAS);
  if (linter !== SKIP) unknown("linter", linter, LINTERS);
  if (shadcn && !tailwind) throw new Error("shadcn/ui needs Tailwind CSS");
  if (database !== SKIP) unknown("database", database, DATABASES);
  if (email !== SKIP) unknown("email provider", email, EMAILS);
  if (auth !== SKIP) {
    unknown("login", auth, AUTHS);
    if (!Object.hasOwn(authsFor(database), auth)) {
      throw new Error(`${AUTHS[auth].label} needs one of these databases: ${AUTHS[auth].databases.join(", ")}`);
    }
  }
  for (const id of oauth) unknown("OAuth provider", id, OAUTH);
  if (auth === "next-auth" && !oauth.length) {
    throw new Error("NextAuth needs at least one OAuth provider: google, github");
  }
}

export async function assertEmpty(directory) {
  try {
    const entries = await readdir(directory);
    if (entries.some((entry) => entry !== ".git" && entry !== ".DS_Store")) {
      throw new Error(`${directory} is not empty`);
    }
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

async function readFeature(id) {
  const directory = join(TEMPLATES, "features", id);
  const manifest = JSON.parse(await readFile(join(directory, "feature.json"), "utf8"));
  return { directory, manifest };
}

const sorted = (object) =>
  Object.fromEntries(Object.entries(object).sort(([a], [b]) => a.localeCompare(b)));

const envLine = ({ name, comment }, value) =>
  `${comment ? `# ${comment}\n` : ""}${name}=${value}\n`;

export async function scaffold(directory, name, choices, { pmVersion } = {}) {
  const invalid = validateName(name);
  if (invalid) throw new Error(invalid);
  validateChoices(choices);
  await assertEmpty(directory);
  await mkdir(directory, { recursive: true });

  await cp(join(TEMPLATES, "base", "files"), directory, { recursive: true });
  // npm strips .gitignore from published packages, so templates use "_".
  await rename(join(directory, "_gitignore"), join(directory, ".gitignore"));

  // Order matters: later features overwrite earlier files.
  const features = [
    ...(choices.tailwind ? ["tailwind"] : []),
    ...(choices.shadcn ? ["shadcn"] : []),
    ...(choices.linter === SKIP ? [] : [choices.linter]),
    ...choices.extras.filter((id) => id !== "ci" && id !== "agent-docs"),
    ...(DATABASES[choices.database]?.features ?? []),
    ...authFeatures(choices.auth, choices.database),
    ...(EMAILS[choices.email]?.features ?? []),
  ];

  const { pm } = choices;
  const pkg = structuredClone(BASE_PACKAGE);
  const pinned = pm === "pnpm" && Boolean(pmVersion);
  if (pinned) pkg.packageManager = `pnpm@${pmVersion}`;
  const env = [
    { name: "NEXT_PUBLIC_SITE_URL", comment: "Public address of the site, used for SEO", value: "http://localhost:3000" },
  ];
  const steps = [];

  for (const id of features) {
    const { directory: source, manifest } = await readFeature(id);
    await cp(join(source, "files"), directory, { recursive: true }).catch((error) => {
      if (error.code !== "ENOENT") throw error;
    });
    for (const key of ["scripts", "dependencies", "devDependencies"]) {
      Object.assign(pkg[key], manifest[key]);
    }
    env.push(...(manifest.env ?? []));
    steps.push(...(manifest.steps ?? []).map((step) => step.replaceAll("npm run", `${pm} run`)));
  }

  const social = oauthSetup(choices.auth, choices.oauth);
  env.push(...social.env);
  steps.push(...social.steps);

  for (const [dependency, range] of Object.entries(pkg.devDependencies)) {
    if (range === "__NEXT__") pkg.devDependencies[dependency] = NEXT;
  }
  pkg.dependencies = sorted(pkg.dependencies);
  pkg.devDependencies = sorted(pkg.devDependencies);

  if (choices.shadcn) {
    const cssPath = join(directory, "src/app/globals.css");
    const css = await readFile(cssPath, "utf8");
    await writeFile(cssPath, css.replace('@import "tailwindcss";\n', '@import "tailwindcss";\n@import "tw-animate-css";\n'));
  }

  const sitePath = join(directory, "src/lib/site.ts");
  const site = await readFile(sitePath, "utf8");
  await writeFile(sitePath, site.replace("__PROJECT_NAME__", name));

  const example = env.map((entry) => envLine(entry, "")).join("\n");
  const local = env
    .map((entry) => envLine(entry, entry.generate ? randomBytes(32).toString("base64") : (entry.value ?? "")))
    .join("\n");

  if (choices.mcp.includes("figma")) {
    steps.push("In Claude Code, run /mcp and sign in to Figma.");
  }
  if (choices.plugins.length) {
    steps.push("Open the folder in Claude Code and accept the trust prompt to install the project plugins.");
  }

  const scripts = ["lint", "typecheck", "build"].filter((script) => pkg.scripts[script]);
  const readme = [
    `# ${name}`,
    "",
    "```bash",
    `${pm} install`,
    `${pm} run dev`,
    "```",
    "",
    "Keys go in `.env.local`. `.env.example` lists every one.",
    "",
    ...(steps.length ? ["## Left to do", "", ...steps.map((step) => `- [ ] ${step}`), ""] : []),
    "## Scripts",
    "",
    ...Object.keys(pkg.scripts).map((script) => `- \`${pm} run ${script}\``),
    "",
  ].join("\n");

  const files = {
    "package.json": `${JSON.stringify({ name, ...pkg }, null, 2)}\n`,
    ".env.example": example,
    ".env.local": local,
    ...social.files,
    "README.md": readme,
    ...aiFiles(choices, scripts),
    ...(choices.extras.includes("ci") ? { ".github/workflows/ci.yml": ciWorkflow(scripts, pm, pinned) } : {}),
  };

  if (pm === "pnpm") {
    // pnpm 10 reads onlyBuiltDependencies; pnpm 11 and newer read allowBuilds.
    files["pnpm-workspace.yaml"] = [
      "onlyBuiltDependencies:",
      ...PNPM_BUILDS.map((dependency) => `  - "${dependency}"`),
      "allowBuilds:",
      ...PNPM_BUILDS.map((dependency) => `  "${dependency}": true`),
      "",
    ].join("\n");
  }

  for (const [path, contents] of Object.entries(files)) {
    await mkdir(dirname(join(directory, path)), { recursive: true });
    await writeFile(join(directory, path), contents);
  }

  return { steps };
}
