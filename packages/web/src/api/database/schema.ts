import { integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { user } from "./auth-schema";
import type { Snapshot } from "../../web/lib/quote-schema";
export * from "./auth-schema";

export const quotations = sqliteTable("quotations", {
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  kind: text("kind", { enum: ["fare", "visa"] }).notNull(),
  id: text("id").notNull(),
  data: text("data", { mode: "json" }).$type<Snapshot>(),
  updatedAt: text("updated_at").notNull(),
  deleted: integer("deleted", { mode: "boolean" }).notNull().default(false),
}, (t) => [primaryKey({ columns: [t.userId, t.kind, t.id] })]);
