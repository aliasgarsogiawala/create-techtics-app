export const SKIP = "skip";

export const PLUGINS = {
  humanizer: {
    label: "Humanizer",
    hint: "rewrites AI-sounding copy",
    marketplace: "humanizer",
    source: { source: "git", url: "https://github.com/blader/humanizer.git" },
  },
  "frontend-design": {
    label: "Frontend design",
    hint: "less templated UI",
    marketplace: "claude-plugins-official",
    source: { source: "github", repo: "anthropics/claude-plugins-official" },
  },
  superpowers: {
    label: "Superpowers",
    hint: "planning, testing and debugging workflows",
    marketplace: "claude-plugins-official",
    source: { source: "github", repo: "anthropics/claude-plugins-official" },
  },
};

export const MCP_SERVERS = {
  figma: {
    label: "Figma",
    hint: "read designs, sign in once",
    config: { type: "http", url: "https://mcp.figma.com/mcp" },
  },
  shadcn: {
    label: "shadcn/ui",
    hint: "add components",
    config: { command: "npx", args: ["-y", "shadcn@latest", "mcp"] },
  },
  context7: {
    label: "Context7",
    hint: "current library docs",
    config: { type: "http", url: "https://mcp.context7.com/mcp" },
  },
  playwright: {
    label: "Playwright",
    hint: "test in a real browser",
    config: { command: "npx", args: ["-y", "@playwright/mcp@latest"] },
  },
  "next-devtools": {
    label: "Next.js devtools",
    hint: "errors and routes from the dev server",
    config: { command: "npx", args: ["-y", "next-devtools-mcp@latest"] },
  },
};

export const DATABASES = {
  convex: { label: "Convex", features: ["convex"] },
  prisma: { label: "Prisma with Neon Postgres", features: ["prisma"] },
  supabase: { label: "Supabase", features: ["supabase"] },
  mongodb: { label: "MongoDB", features: ["mongodb"] },
  firebase: { label: "Firebase (Firestore)", features: ["firebase"] },
};

/** Without `databases`, a login works with any database, or none. */
export const AUTHS = {
  clerk: { label: "Clerk", hint: "hosted, with ready-made screens" },
  "next-auth": { label: "NextAuth (Auth.js)", hint: "OAuth sign-in" },
  "better-auth": {
    label: "Better Auth",
    hint: "email and password, plus OAuth",
    databases: ["prisma", "mongodb"],
  },
  supabase: {
    label: "Supabase Auth",
    hint: "email and password, plus OAuth",
    databases: ["supabase"],
  },
  firebase: {
    label: "Firebase Auth",
    hint: "email and password, plus OAuth",
    databases: ["firebase"],
  },
};

export const OAUTH = {
  google: { label: "Google" },
  github: { label: "GitHub" },
};

export function authsFor(database) {
  return Object.fromEntries(
    Object.entries(AUTHS).filter(
      ([, { databases }]) => !databases || databases.includes(database),
    ),
  );
}

export const EMAILS = {
  resend: { label: "Resend", features: ["resend"] },
};

export const STYLING = {
  tailwind: { label: "Tailwind CSS" },
  shadcn: { label: "shadcn/ui", hint: "component setup, needs Tailwind" },
};

export const LINTERS = {
  biome: { label: "Biome", hint: "lint and format in one" },
  eslint: { label: "ESLint + Prettier" },
};

export const EXTRAS = {
  seo: { label: "SEO files", hint: "sitemap, robots, link preview image" },
  "error-pages": { label: "Error pages", hint: "error, loading, not found" },
  "security-headers": { label: "Security headers" },
  ci: { label: "GitHub Actions", hint: "checks every push" },
  "agent-docs": { label: "Agent instructions", hint: "AGENTS.md and Claude commands" },
};

export const PACKAGE_MANAGERS = ["pnpm", "npm", "yarn", "bun"];

/** Dependencies allowed to run their install scripts under pnpm. */
export const PNPM_BUILDS = [
  "@firebase/util",
  "@prisma/engines",
  "esbuild",
  "prisma",
  "protobufjs",
  "sharp",
  "unrs-resolver",
];

export const DEFAULTS = {
  pm: "pnpm",
  tailwind: true,
  shadcn: true,
  linter: "biome",
  extras: Object.keys(EXTRAS),
  plugins: Object.keys(PLUGINS),
  mcp: ["figma", "shadcn", "context7"],
  database: SKIP,
  auth: SKIP,
  oauth: [],
  email: SKIP,
};
