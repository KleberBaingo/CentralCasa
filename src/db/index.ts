import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL não definida. Copie .env.example para .env");

// Reaproveita a conexão entre recargas no modo dev.
const globalForDb = globalThis as unknown as { pg?: ReturnType<typeof postgres> };

// prepare:false é necessário com o pooler do Neon (pgbouncer).
const client = globalForDb.pg ?? postgres(url, { prepare: false, max: 5 });
if (process.env.NODE_ENV !== "production") globalForDb.pg = client;

export const db = drizzle(client, { schema });
export { schema };
