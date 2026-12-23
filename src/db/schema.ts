import {
  boolean,
  date,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  index,
} from "drizzle-orm/pg-core";

/* ───────────────────────── Login (tabelas do Better Auth) ───────────────────────── */

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  /**
   * Casa compartilhada: se preenchido, este usuário vê e edita os dados do "dono da casa".
   * Todos os dados ficam gravados com o id do dono (ver requireUser em lib/session.ts).
   */
  householdOwnerId: text("household_owner_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/** Convites para entrar na casa (link com token, uso único). */
export const invites = pgTable("invites", {
  id: uuid("id").primaryKey().defaultRandom(),
  ownerId: text("owner_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  usedBy: text("used_by").references(() => user.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

/* ───────────────────────── Enums ───────────────────────── */

export const taskStatus = pgEnum("task_status", ["todo", "doing", "done"]);
export const dayPeriod = pgEnum("day_period", ["any", "morning", "afternoon", "night"]);
export const contentStage = pgEnum("content_stage", [
  "idea",
  "creating",
  "review",
  "changes",
  "approved",
  "published",
]);
export const contentPlatform = pgEnum("content_platform", [
  "instagram",
  "youtube",
  "tiktok",
  "x",
  "pinterest",
  "facebook",
  "linkedin",
  "blog",
  "other",
  "kwai",
]);

export const campaignKind = pgEnum("campaign_kind", ["publi", "projeto"]);
export const campaignStatus = pgEnum("campaign_status", ["negociando", "ativa", "entregue", "encerrada"]);
/** Aprovação da marca em cada entregável. */
export const brandApproval = pgEnum("brand_approval", ["pendente", "enviado", "ajustes", "aprovado"]);

/* ───────────────────────── Projetos / etiquetas ───────────────────────── */

export const projects = pgTable("projects", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  color: text("color").notNull().default("#c8843a"),
  archived: boolean("archived").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ───────────────────────── Tarefas ───────────────────────── */

export const tasks = pgTable(
  "tasks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    projectId: uuid("project_id").references(() => projects.id, { onDelete: "set null" }),
    /** Quem faz (membro da casa). */
    assigneeId: text("assignee_id").references(() => user.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    notes: text("notes"),
    status: taskStatus("status").notNull().default("todo"),
    /** Dia em que a tarefa está planejada (null = caixa de entrada, sem dia). */
    date: date("date"),
    period: dayPeriod("period").notNull().default("any"),
    /** Ordem dentro da coluna (dia + período) para o arrastar-e-soltar. */
    position: integer("position").notNull().default(0),
    /** Repetição: daily | weekdays | weekly | monthly (ver src/lib/week.ts). */
    recurrence: text("recurrence"),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("tasks_user_date_idx").on(t.userId, t.date)],
);

export const taskChecklistItems = pgTable("task_checklist_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  taskId: uuid("task_id")
    .notNull()
    .references(() => tasks.id, { onDelete: "cascade" }),
  text: text("text").notNull(),
  done: boolean("done").notNull().default(false),
  position: integer("position").notNull().default(0),
});

/* ───────────────────────── Hábitos ───────────────────────── */

export const habits = pgTable("habits", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  icon: text("icon").notNull().default("🌱"),
  color: text("color").notNull().default("#3f5234"),
  /** Dias da semana em que o hábito vale (0 = domingo … 6 = sábado). */
  daysOfWeek: integer("days_of_week").array().notNull().default([0, 1, 2, 3, 4, 5, 6]),
  /** Quantas vezes por dia (ex.: 8 copos de água). */
  targetPerDay: integer("target_per_day").notNull().default(1),
  archived: boolean("archived").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const habitLogs = pgTable(
  "habit_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    habitId: uuid("habit_id")
      .notNull()
      .references(() => habits.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    count: integer("count").notNull().default(1),
  },
  (t) => [uniqueIndex("habit_logs_habit_date_uq").on(t.habitId, t.date)],
);

/* ───────────────────────── Agenda ───────────────────────── */

export const events = pgTable(
  "events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    location: text("location"),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    allDay: boolean("all_day").notNull().default(false),
    recurrence: text("recurrence"),
    color: text("color"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("events_user_start_idx").on(t.userId, t.startsAt)],
);

/* ───────────────────────── Campanhas / publis ───────────────────────── */

export const campaigns = pgTable("campaigns", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  /** Marca ou cliente (vazio em projetos próprios). */
  brand: text("brand"),
  kind: campaignKind("kind").notNull().default("publi"),
  status: campaignStatus("status").notNull().default("ativa"),
  color: text("color").notNull().default("#c8843a"),
  /** Prazo final da campanha. */
  dueDate: date("due_date"),
  /** Cachê em centavos. */
  feeCents: integer("fee_cents"),
  /** Data prevista do pagamento. */
  paymentDue: date("payment_due"),
  paidAt: timestamp("paid_at", { withTimezone: true }),
  contact: text("contact"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ───────────────────────── Conteúdo ───────────────────────── */

export const contentItems = pgTable(
  "content_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    projectId: uuid("project_id").references(() => projects.id, { onDelete: "set null" }),
    campaignId: uuid("campaign_id").references(() => campaigns.id, { onDelete: "set null" }),
    assigneeId: text("assignee_id").references(() => user.id, { onDelete: "set null" }),
    /** Aprovação da marca (só faz sentido em publis). */
    approval: brandApproval("approval"),
    /** Prazo de entrega combinado. */
    dueDate: date("due_date"),
    title: text("title").notNull(),
    description: text("description"),
    platform: contentPlatform("platform").notNull().default("instagram"),
    /** Formato livre: Reels, Carrossel, Vídeo, Post, Pin… */
    format: text("format"),
    stage: contentStage("stage").notNull().default("idea"),
    /** Nota de 0 a 10 para priorizar ideias. */
    score: integer("score"),
    position: integer("position").notNull().default(0),
    /** Link do post publicado (ou referência). */
    link: text("link"),
    /** URL de uma imagem de capa / prévia. */
    coverUrl: text("cover_url"),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("content_user_stage_idx").on(t.userId, t.stage)],
);

/** Checklist de itens de um post (roupas, produtos, cenário, equipamentos…). */
export const contentChecklistItems = pgTable("content_checklist_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  contentId: uuid("content_id")
    .notNull()
    .references(() => contentItems.id, { onDelete: "cascade" }),
  text: text("text").notNull(),
  done: boolean("done").notNull().default(false),
  position: integer("position").notNull().default(0),
});
