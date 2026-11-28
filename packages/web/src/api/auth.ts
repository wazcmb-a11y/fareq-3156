import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { runableManagedAuth } from "@runablehq/managed-auth/server";
import { db } from "./database";

const websiteOrigin = process.env.WEBSITE_URL ? new URL(process.env.WEBSITE_URL).origin : "";
export function isTrustedAppOrigin(origin: string) {
  return origin === websiteOrigin || (String(import.meta.env?.DEV) === "true" && (origin === process.env.AUTH_PREVIEW_PROXY_ORIGIN || /^http:\/\/(localhost|127\.0\.0\.1):[0-9]+$/.test(origin)));
}

export const auth = betterAuth({
  basePath: "/api/auth",
  baseURL: process.env.WEBSITE_URL,
  database: drizzleAdapter(db, { provider: "sqlite" }),
  emailAndPassword: { enabled: true, minPasswordLength: 10 },
  account: { accountLinking: { enabled: false } },
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins: (request) => {
    const origin = request?.headers.get("origin") ?? "";
    return [websiteOrigin, ...(origin && isTrustedAppOrigin(origin) ? [origin] : [])].filter(Boolean);
  },
  plugins: [...runableManagedAuth({ applicationId: process.env.APPLICATION_ID!, issuer: process.env.VITE_RUNABLE_AUTH_ISSUER! })],
});
