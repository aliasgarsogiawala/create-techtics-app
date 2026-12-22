import NextAuth from "next-auth";
import { providers } from "@/lib/auth-providers";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers,
  pages: { signIn: "/sign-in" },
});
