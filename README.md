# create-techtics-app

Start a Next.js app with styling, a database, login and AI coding tools already set up.

```bash
npx create-techtics-app my-app
```

## Every project gets

Next.js (App Router) with TypeScript, a starter page, page metadata, a checked
way to read environment variables and `.env.example`.

## You choose (each one can be skipped)

| Question | Options |
| --- | --- |
| Styling | Tailwind CSS (skipping gives plain CSS) |
| Component library | shadcn/ui (needs Tailwind) |
| Linting and formatting | Biome, ESLint with Prettier |
| Extras | SEO files, error pages, security headers, GitHub Actions, agent instructions |
| Claude plugins | Humanizer, Frontend design, Superpowers |
| MCP servers | Figma, shadcn/ui, Context7, Playwright, Next.js devtools |
| Database | Convex, Prisma with Neon, Supabase, MongoDB, Firebase |
| Login | Clerk, NextAuth (Auth.js), Better Auth (Prisma, MongoDB), Supabase Auth, Firebase Auth |
| OAuth sign-in (pick any) | Google, GitHub |
| Email | Resend |
| Git | yes or skip |
| Install | pnpm (default), npm, or skip |

Clerk sets its sign-in providers in its own dashboard, so it skips the OAuth question.

If pnpm is not on your machine and you choose it, it is installed globally with
`npm install -g pnpm`.

## Without the questions

```bash
npx create-techtics-app my-app --yes --database prisma --auth better-auth --oauth google,github --email resend
npx create-techtics-app --help
```

`--yes` uses Tailwind, shadcn/ui, Biome, every extra, all three plugins and the
Figma, shadcn and Context7 servers, creates the git repository, installs with
pnpm, and skips database, login and email.

## About the plugins and MCP servers

They are written into the project as settings (`.claude/settings.json`,
`.mcp.json`), not copied. They are third-party tools under their own licences.
Each person who opens the project is asked to trust it, approves the servers, and
signs in to Figma themselves.

## Working on this package

```bash
npm install
npm test
node bin/cli.js ../try-it
```

Templates live in `templates/`. A feature is a folder with a `feature.json`
(dependencies, scripts, environment variables, next steps) and a `files/` tree
that is copied over the base app.

Requires Node 22.12 or newer. MIT licence.
