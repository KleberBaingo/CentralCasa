import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { resetPasswordEmail, sendEmail } from "./email";

// Na Vercel, usa o domínio de produção automaticamente se BETTER_AUTH_URL não estiver definida.
const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : undefined;

/** Convite válido = existe, não foi usado e não expirou. */
export async function findValidInvite(token: string | null | undefined) {
  if (!token) return null;
  const [inv] = await db
    .select()
    .from(schema.invites)
    .where(and(eq(schema.invites.token, token), isNull(schema.invites.usedAt), gt(schema.invites.expiresAt, new Date())));
  return inv ?? null;
}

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
  user: {
    additionalFields: {
      householdOwnerId: { type: "string", required: false, input: false },
    },
  },
  emailAndPassword: {
    enabled: true,
    // "Esqueci minha senha": manda um link (vale 1 hora) para /redefinir-senha.
    resetPasswordTokenExpiresIn: 60 * 60,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, token }, request) => {
      const origin = request?.headers.get("origin") ?? process.env.BETTER_AUTH_URL ?? vercelUrl ?? "";
      const url = `${origin}/redefinir-senha?token=${encodeURIComponent(token)}`;
      await sendEmail({ to: user.email, ...resetPasswordEmail(user.name, url) });
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 dias logado
  },
  hooks: {
    // Cadastro fechado: só com ALLOW_SIGNUP=true ou com um link de convite válido.
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== "/sign-up/email") return;
      if (process.env.ALLOW_SIGNUP === "true") return;
      const token = ctx.headers?.get("x-invite-token");
      if (!(await findValidInvite(token))) {
        throw new APIError("FORBIDDEN", { message: "Cadastro fechado. Peça um link de convite." });
      }
    }),
  },
  plugins: [nextCookies()],
});
