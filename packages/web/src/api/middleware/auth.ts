import { ORPCError } from "@orpc/server";
import { base } from "../__core/app";
import { auth, isTrustedAppOrigin } from "../auth";

export const authed = base.use(async ({ context, next }) => {
  const session = await auth.api.getSession({ headers: context.headers });
  if (!session) throw new ORPCError("UNAUTHORIZED");
  const origin = context.headers.get("origin");
  if (origin && !isTrustedAppOrigin(origin)) throw new ORPCError("FORBIDDEN");
  return next({ context: { user: session.user } });
});
