import "dotenv/config";
import { rm } from "node:fs/promises";
import path from "node:path";
import postgres from "postgres";
import { hashPassword } from "better-auth/crypto";

/** Usuário dono usado pelos testes. Recriado do zero a cada execução (apaga os dados dele). */
export const OWNER = { name: "Dono Teste", email: "dono@e2e.test", password: "senha12345" };
export const MEMBER = { name: "Esposa Teste", email: "esposa@e2e.test", password: "senha12345" };

export const OUTBOX = path.resolve("test-results-outbox.jsonl");

export default async function globalSetup() {
  await rm(OUTBOX, { force: true });
  const sql = postgres(process.env.DATABASE_URL!, { prepare: false, max: 1 });
  try {
    await sql`delete from "user" where email like '%@e2e.test'`;
    const id = `e2e-${Date.now()}`;
    await sql`insert into "user" (id, name, email, email_verified) values (${id}, ${OWNER.name}, ${OWNER.email}, true)`;
    await sql`insert into account (id, account_id, provider_id, user_id, password)
              values (${`acc-${id}`}, ${id}, 'credential', ${id}, ${await hashPassword(OWNER.password)})`;
  } finally {
    await sql.end();
  }
}
