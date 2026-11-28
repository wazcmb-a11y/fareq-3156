import { ORPCError } from "@orpc/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../database";
import { quotations as records } from "../database/schema";
import { authed } from "../middleware/auth";
import { snapshot, type Snapshot } from "../../web/lib/quote-schema";

const kind = z.enum(["fare", "visa"]);
const id = z.string().min(1).max(100);
const account = z.object({ account: z.string().min(1) });
const item = snapshot.refine((x) => x.q.id.length <= 100 && JSON.stringify(x).length <= 384_000, "Quotation is too large");
const target = [records.userId, records.kind, records.id];
const key = (userId: string, kind: Snapshot["kind"], id: string) => and(eq(records.userId, userId), eq(records.kind, kind), eq(records.id, id));
function match(expected: string, actual: string) {
  if (expected !== actual) throw new ORPCError("FORBIDDEN");
}

export const quotations = {
  list: authed.input(account).handler(async ({ input, context }) => {
    match(input.account, context.user.id);
    const rows = await db.select({ data: records.data }).from(records).where(and(eq(records.userId, context.user.id), eq(records.deleted, false))).orderBy(desc(records.updatedAt));
    return rows.flatMap(({ data }) => data ? [data] : []);
  }),
  save: authed.input(account.extend({ item })).handler(async ({ input, context }) => {
    const userId = context.user.id;
    match(input.account, userId);
    const data: Snapshot = input.item;
    const id = data.q.id || crypto.randomUUID();
    const updatedAt = new Date().toISOString();
    data.q = { ...data.q, id, updatedAt } as typeof data.q;
    const saved = await db.insert(records).values({ userId, kind: data.kind, id, updatedAt, data }).onConflictDoUpdate({ target, set: { data, updatedAt }, setWhere: eq(records.deleted, false) }).returning({ id: records.id });
    if (!saved.length) throw new ORPCError("CONFLICT", { message: "This quotation was deleted. Start a new quotation to save a copy." });
    return data;
  }),
  importOne: authed.input(account.extend({ item })).handler(async ({ input, context }) => {
    const userId = context.user.id;
    match(input.account, userId);
    const data = input.item;
    const id = data.q.id;
    if (!id) throw new ORPCError("BAD_REQUEST");
    const result = await db.insert(records).values({ userId, kind: data.kind, id, updatedAt: data.q.updatedAt, data }).onConflictDoNothing({ target }).returning({ id: records.id });
    return result.length > 0;
  }),
  remove: authed.input(account.extend({ kind, id })).handler(async ({ input, context }) => {
    const userId = context.user.id;
    match(input.account, userId);
    await db.update(records).set({ data: null, deleted: true }).where(key(userId, input.kind, input.id));
    return true;
  }),
};
