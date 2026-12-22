#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { basename, resolve } from "node:path";
import { parseArgs } from "node:util";
import * as p from "@clack/prompts";
import { banner } from "../src/banner.js";
import {
  AUTHS,
  authsFor,
  DATABASES,
  DEFAULTS,
  EMAILS,
  EXTRAS,
  LINTERS,
  MCP_SERVERS,
  OAUTH,
  PACKAGE_MANAGERS,
  PLUGINS,
  SKIP,
  STYLING,
} from "../src/options.js";
import { assertEmpty, scaffold, validateName } from "../src/scaffold.js";

const HELP = `Usage: npx create-techtics-app [project-name] [options]

  --tailwind / --no-tailwind
  --shadcn / --no-shadcn
  --linter <id>     ${Object.keys(LINTERS).join(" | ")} | skip
  --extras <list>   ${Object.keys(EXTRAS).join(",")} | skip
  --database <id>   ${Object.keys(DATABASES).join(" | ")} | skip
  --auth <id>       ${Object.keys(AUTHS).join(" | ")} | skip
  --oauth <list>    ${Object.keys(OAUTH).join(",")} | skip
  --email <id>      ${Object.keys(EMAILS).join(" | ")} | skip
  --plugins <list>  ${Object.keys(PLUGINS).join(",")} | skip
  --mcp <list>      ${Object.keys(MCP_SERVERS).join(",")} | skip
  --pm <name>       ${PACKAGE_MANAGERS.join(" | ")} (default: pnpm)
  --install / --no-install
  --git / --no-git
  -y, --yes         use defaults for anything not given
  -h, --help
`;

function ask(value) {
  if (p.isCancel(value)) {
    p.cancel("Cancelled. Nothing was created.");
    process.exit(0);
  }
  return value;
}

const list = (value) =>
  value === SKIP ? [] : value.split(",").map((item) => item.trim()).filter(Boolean);

const toOptions = (table) =>
  Object.entries(table).map(([value, { label, hint }]) => ({ value, label, hint }));

const withSkip = (table) => [...toOptions(table), { value: SKIP, label: "Skip" }];

function run(command, args, cwd, stdio = "inherit") {
  return spawnSync(command, args, { cwd, stdio, shell: process.platform === "win32" }).status === 0;
}

/** pnpm, unless the command was started with yarn or bun. */
function preferredManager() {
  const agent = process.env.npm_config_user_agent ?? "";
  return ["yarn", "bun"].find((name) => agent.startsWith(name)) ?? DEFAULTS.pm;
}

function versionOf(command) {
  const result = spawnSync(command, ["--version"], {
    encoding: "utf8",
    shell: process.platform === "win32",
  });
  return result.status === 0 ? result.stdout.trim() : undefined;
}

async function main() {
  const { values: flags, positionals } = parseArgs({
    allowPositionals: true,
    allowNegative: true,
    options: {
      tailwind: { type: "boolean" },
      shadcn: { type: "boolean" },
      linter: { type: "string" },
      extras: { type: "string" },
      database: { type: "string" },
      auth: { type: "string" },
      oauth: { type: "string" },
      email: { type: "string" },
      plugins: { type: "string" },
      mcp: { type: "string" },
      pm: { type: "string" },
      install: { type: "boolean" },
      git: { type: "boolean" },
      yes: { type: "boolean", short: "y", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });

  if (flags.help) return console.log(HELP);

  const interactive = !flags.yes && process.stdin.isTTY;
  if (process.stdout.isTTY) console.log(banner());
  p.intro("create-techtics-app");

  let target = positionals[0];
  if (!target) {
    if (!interactive) throw new Error("Give a project name: create-techtics-app my-app");
    target = ask(await p.text({ message: "Project name", placeholder: "my-app", validate: validateName }));
  }
  const directory = resolve(target);
  const name = basename(directory);
  const invalid = validateName(name);
  if (invalid) throw new Error(invalid);
  await assertEmpty(directory);

  const choose = async (flag, fallback, prompt) => {
    if (flag !== undefined) return flag;
    return interactive ? ask(await prompt()) : fallback;
  };

  const multi = (message, table, initialValues) => () =>
    p.multiselect({
      message: `${message} (pick any: space ticks, enter confirms, none skips)`,
      options: toOptions(table),
      initialValues,
      required: false,
    });

  const yesOrSkip = (flag, message, label = "Yes") =>
    choose(flag, true, () =>
      p.select({
        message,
        options: [
          { value: true, label },
          { value: false, label: "Skip" },
        ],
      }),
    );

  const tailwind = await yesOrSkip(flags.tailwind, "Styling", STYLING.tailwind.label);
  if (!tailwind && flags.shadcn) throw new Error("shadcn/ui needs Tailwind CSS");
  const shadcn = tailwind
    ? await yesOrSkip(flags.shadcn, "Component library", STYLING.shadcn.label)
    : false;
  const linter = await choose(flags.linter, DEFAULTS.linter, () =>
    p.select({ message: "Linting and formatting", options: withSkip(LINTERS) }),
  );
  const extras = await choose(
    flags.extras && list(flags.extras),
    DEFAULTS.extras,
    multi("Extras", EXTRAS, DEFAULTS.extras),
  );

  const plugins = await choose(
    flags.plugins && list(flags.plugins),
    DEFAULTS.plugins,
    multi("Claude plugins", PLUGINS, DEFAULTS.plugins),
  );
  const mcpDefaults = DEFAULTS.mcp.filter((id) => shadcn || id !== "shadcn");
  const mcp = await choose(
    flags.mcp && list(flags.mcp),
    mcpDefaults,
    multi("MCP servers", MCP_SERVERS, mcpDefaults),
  );
  const database = await choose(flags.database, DEFAULTS.database, () =>
    p.select({ message: "Database", options: withSkip(DATABASES), initialValue: DEFAULTS.database }),
  );

  const auth = await choose(flags.auth, DEFAULTS.auth, () =>
    p.select({ message: "Login", options: withSkip(authsFor(database)), initialValue: DEFAULTS.auth }),
  );

  // Clerk picks its providers in its own dashboard.
  let oauth = flags.oauth ? list(flags.oauth) : DEFAULTS.oauth;
  if (interactive && flags.oauth === undefined && auth !== SKIP && auth !== "clerk") {
    const required = auth === "next-auth";
    oauth = ask(
      await p.multiselect({
        message: `OAuth sign-in (space ticks, enter confirms${required ? ", pick at least one" : ", none skips"})`,
        options: toOptions(OAUTH),
        initialValues: required ? ["google"] : [],
        required,
      }),
    );
  }

  const email = await choose(flags.email, DEFAULTS.email, () =>
    p.select({ message: "Email sending", options: withSkip(EMAILS), initialValue: DEFAULTS.email }),
  );

  const git = await yesOrSkip(flags.git, "Create a git repository?");
  const preferred = flags.pm ?? preferredManager();
  let pm = preferred;
  let install = flags.install ?? true;
  if (interactive && flags.install === undefined) {
    const offered = [...new Set([preferred, "pnpm", "npm"])];
    const answer = ask(
      await p.select({
        message: "Install dependencies",
        options: [
          ...offered.map((value) => ({
            value,
            label: value,
            hint: value === "pnpm" && !versionOf("pnpm") ? "will be installed first" : undefined,
          })),
          { value: SKIP, label: "Skip" },
        ],
      }),
    );
    install = answer !== SKIP;
    if (install) pm = answer;
  }

  if (!PACKAGE_MANAGERS.includes(pm)) {
    throw new Error(`Unknown package manager "${pm}". Options: ${PACKAGE_MANAGERS.join(", ")}`);
  }
  if (install && pm === "pnpm" && !versionOf("pnpm")) {
    p.log.step("pnpm is not installed, installing it with npm install -g pnpm");
    if (!run("npm", ["install", "-g", "pnpm"])) {
      p.log.warn("Could not install pnpm, so dependencies will be installed with npm.");
      pm = "npm";
    }
  }

  const { steps } = await scaffold(directory, name, {
    tailwind,
    shadcn,
    linter,
    extras,
    plugins,
    mcp,
    database,
    auth,
    oauth,
    email,
    pm,
  }, { pmVersion: versionOf("pnpm") });
  p.log.success(`Created ${name}`);

  let installed = false;
  if (install) {
    p.log.step(`Installing with ${pm}`);
    installed = run(pm, ["install"], directory);
    if (!installed) p.log.warn(`Install failed. Run "${pm} install" inside the folder.`);
    // Sort imports and wrap lines to match whatever was generated.
    else if (linter !== SKIP) run(pm, ["run", "format"], directory, "ignore");
  }

  if (git) {
    if (run("git", ["rev-parse", "--is-inside-work-tree"], directory, "ignore")) {
      p.log.info("Already inside a git repository, so no new one was created.");
    } else if (run("git", ["init", "-q"], directory)) {
      run("git", ["add", "-A"], directory, "ignore");
      if (!run("git", ["commit", "-qm", "Initial commit from create-techtics-app"], directory, "ignore")) {
        p.log.warn("Git repository created, but the first commit failed. Check your git name and email.");
      }
    }
  }

  const next = [`cd ${target}`, ...(installed ? [] : [`${pm} install`]), `${pm} run dev`];
  p.note(next.join("\n"), "Next");
  if (steps.length) p.log.message(steps.map((step) => `• ${step}`).join("\n"));
  p.outro("Done. The same list is in the README.");
}

main().catch((error) => {
  p.log.error(error.message);
  process.exit(1);
});
