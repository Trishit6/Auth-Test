import { defineApp } from "convex/server";
import { v } from "convex/values";

// Declaring the Clerk issuer here gives us a typed `env` in
// `convex/_generated/server.ts` and makes deploys fail early when it's missing.
// Resend vars are optional so local/dev deployments without email still work.
const app = defineApp({
  env: {
    CLERK_JWT_ISSUER_DOMAIN: v.string(),
    RESEND_API_KEY: v.optional(v.string()),
    RESEND_FROM_EMAIL: v.optional(v.string()),
    RESEND_WELCOME_TEMPLATE_ID: v.optional(v.string()),
  },
});

export default app;
