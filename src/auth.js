/** Which template folders a login choice needs, and the files built from the OAuth picks. */
import { OAUTH, SKIP } from "./options.js";

export function authFeatures(auth, database) {
  switch (auth) {
    case SKIP:
      return [];
    case "clerk":
      return database === "convex" ? ["clerk", "clerk-convex"] : ["clerk"];
    case "next-auth":
      return ["next-auth"];
    case "better-auth":
      return ["auth-ui", "better-auth", `better-auth-${database}`];
    default:
      return ["auth-ui", `${auth}-auth`];
  }
}

const NEXT_AUTH = { google: "Google", github: "GitHub" };
const OWN_KEYS = ["better-auth", "next-auth"];

export function oauthSetup(auth, oauth) {
  const files = {};
  const env = [];
  const steps = [];
  if (auth === SKIP || auth === "clerk") return { files, env, steps };

  files["src/lib/oauth.ts"] = `export type OAuthProvider = ${Object.keys(OAUTH).map((id) => `"${id}"`).join(" | ")};

export const oauthProviders: { id: OAuthProvider; label: string }[] = [
${oauth.map((id) => `  { id: "${id}", label: "${OAUTH[id].label}" },\n`).join("")}];
`;

  if (auth === "next-auth") {
    files["src/lib/auth-providers.ts"] = `${oauth.map((id) => `import ${NEXT_AUTH[id]} from "next-auth/providers/${id}";\n`).join("")}
export const providers = [${oauth.map((id) => NEXT_AUTH[id]).join(", ")}];
`;
  }

  if (auth === "better-auth") {
    const entries = oauth.map((id) => {
      const name = id.toUpperCase();
      return `  ...(process.env.${name}_CLIENT_ID && process.env.${name}_CLIENT_SECRET
    ? {
        ${id}: {
          clientId: process.env.${name}_CLIENT_ID,
          clientSecret: process.env.${name}_CLIENT_SECRET,
        },
      }
    : {}),\n`;
    });
    files["src/lib/social-providers.ts"] = `export const socialProviders = {\n${entries.join("")}};\n`;
  }

  for (const id of oauth) {
    const { label } = OAUTH[id];
    if (OWN_KEYS.includes(auth)) {
      const name = id.toUpperCase();
      const [clientId, secret] =
        auth === "next-auth" ? [`AUTH_${name}_ID`, `AUTH_${name}_SECRET`] : [`${name}_CLIENT_ID`, `${name}_CLIENT_SECRET`];
      env.push({ name: clientId, comment: `${label} OAuth app` }, { name: secret });
      steps.push(
        `Create a ${label} OAuth app with the callback URL http://localhost:3000/api/auth/callback/${id} and fill in ${clientId} and ${secret}.`,
      );
    } else {
      const where = auth === "supabase" ? "Authentication > Providers in Supabase" : "Authentication > Sign-in method in Firebase";
      steps.push(`Turn on ${label} under ${where}.`);
    }
  }
  return { files, env, steps };
}
