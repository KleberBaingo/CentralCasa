import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/db";
import * as schema from "@/db/schema";

// Na Vercel, usa o domínio de produção automaticamente se BETTER_AUTH_URL não estiver definida.
const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : undefined;

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL ?? vercelUrl,
  trustedOrigins: [vercelUrl, process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`].filter(
    (o): o is string => Boolean(o),
  ),
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  emailAndPassword: {
    enabled: true,
    // App pessoal: cadastro fica fechado depois que você cria sua conta.
    disableSignUp: process.env.ALLOW_SIGNUP !== "true",
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 dias logado
  },
  plugins: [nextCookies()],
});
