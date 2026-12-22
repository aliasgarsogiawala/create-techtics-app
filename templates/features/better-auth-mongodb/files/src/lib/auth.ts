import "server-only";
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { nextCookies } from "better-auth/next-js";
import { getDb, getMongoClient } from "@/lib/db";
import { required } from "@/lib/env";
import { socialProviders } from "@/lib/social-providers";

function createAuth() {
  return betterAuth({
    secret: required("BETTER_AUTH_SECRET", process.env.BETTER_AUTH_SECRET),
    database: mongodbAdapter(getDb(), { client: getMongoClient() }),
    emailAndPassword: { enabled: true },
    socialProviders,
    plugins: [nextCookies()],
  });
}

let auth: ReturnType<typeof createAuth> | undefined;

export function getAuth() {
  auth ??= createAuth();
  return auth;
}
