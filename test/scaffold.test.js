import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { authsFor, DATABASES, DEFAULTS, OAUTH, SKIP } from "../src/options.js";
import { scaffold } from "../src/scaffold.js";

const root = await mkdtemp(join(tmpdir(), "cta-"));
after(() => rm(root, { recursive: true, force: true }));

let count = 0;
async function make(choices) {
  const directory = join(root, `app-${count++}`);
  await scaffold(directory, "app", { ...DEFAULTS, ...choices });
  const read = (path) => readFile(join(directory, path), "utf8");
  return { directory, read, has: (path) => existsSync(join(directory, path)) };
}

test("skipping everything leaves only the base app", async () => {
  const app = await make({
    plugins: [], mcp: [], extras: [], tailwind: false, shadcn: false, linter: SKIP,
  });
  const pkg = JSON.parse(await app.read("package.json"));
  assert.equal(pkg.name, "app");
  assert.ok(!app.has(".mcp.json"));
  assert.ok(!app.has(".claude/settings.json"));
  assert.ok(!app.has(".claude/commands/humanize.md"));
  assert.ok(!app.has("src/app/sign-in"));
  assert.ok(app.has(".gitignore"));
  for (const path of ["AGENTS.md", ".github", "biome.json", "eslint.config.mjs", "postcss.config.mjs", "components.json", "src/app/sitemap.ts", "src/app/error.tsx"]) {
    assert.ok(!app.has(path), path);
  }
  assert.ok(!/tailwind|biome|eslint/.test(await app.read("package.json")));
});

test("defaults write plugin and MCP config", async () => {
  const app = await make({});
  const settings = JSON.parse(await app.read(".claude/settings.json"));
  assert.ok(settings.enabledPlugins["humanizer@humanizer"]);
  const mcp = JSON.parse(await app.read(".mcp.json"));
  assert.equal(mcp.mcpServers.figma.url, "https://mcp.figma.com/mcp");
});

for (const database of [SKIP, ...Object.keys(DATABASES)]) {
  for (const auth of [SKIP, ...Object.keys(authsFor(database))]) {
    test(`${database}, login ${auth}`, async () => {
      const app = await make({ database, auth, oauth: Object.keys(OAUTH), email: "resend" });
      const page = auth === "clerk" ? "src/app/sign-in/[[...sign-in]]/page.tsx" : "src/app/sign-in/page.tsx";
      assert.equal(app.has(page), auth !== SKIP);
      const source = await app.read("src/lib/site.ts");
      assert.ok(!source.includes("__PROJECT_NAME__"));
      assert.ok(!(await app.read("package.json")).includes("__NEXT__"));
      const example = await app.read(".env.example");
      assert.match(example, /RESEND_API_KEY=\n/);
      for (const file of await readdir(join(app.directory, "src"), { recursive: true })) {
        if (!/\.tsx?$/.test(file)) continue;
        const code = await app.read(join("src", file));
        for (const [, name] of code.matchAll(/process\.env\.([A-Z_]+)/g)) {
          if (name !== "NODE_ENV") assert.ok(example.includes(`${name}=`), `${name} missing from .env.example`);
        }
      }
    });
  }
}

test("secrets are generated locally and left blank in the example", async () => {
  const app = await make({ database: "prisma", auth: "better-auth" });
  assert.match(await app.read(".env.local"), /BETTER_AUTH_SECRET=.{40,}/);
  assert.match(await app.read(".env.example"), /BETTER_AUTH_SECRET=\n/);
});

test("refuses a folder that has files in it", async () => {
  const app = await make({});
  await writeFile(join(app.directory, "keep.txt"), "mine");
  await assert.rejects(scaffold(app.directory, "app", DEFAULTS), /not empty/);
});

test("refuses bad names and impossible choices", async () => {
  await assert.rejects(scaffold(join(root, "x"), "Bad Name", DEFAULTS), /lowercase/);
  await assert.rejects(make({ database: "convex", auth: "better-auth" }), /needs one of/);
  await assert.rejects(make({ auth: "next-auth", oauth: [] }), /at least one/);
  await assert.rejects(make({ database: "mysql" }), /Unknown database/);
});

test("each linter brings only its own setup, and CI runs what exists", async () => {
  const eslint = await make({ linter: "eslint" });
  assert.ok(eslint.has("eslint.config.mjs"));
  assert.ok(!eslint.has("biome.json"));
  assert.match(await eslint.read(".github/workflows/ci.yml"), /npm run lint/);
  const none = await make({ linter: SKIP });
  assert.doesNotMatch(await none.read(".github/workflows/ci.yml"), /npm run lint/);
});

test("shadcn without Tailwind is refused", async () => {
  await assert.rejects(make({ tailwind: false, shadcn: true }), /needs Tailwind/);
});
