"use node";

import { Resend } from "resend";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { env, internalAction } from "./_generated/server";

// Published template in this project's Resend account (alias: "welcome").
// The copy lives in Resend, so it can be edited without a deploy. Override the
// ID with `pnpm exec convex env set RESEND_WELCOME_TEMPLATE_ID <id>`.
const DEFAULT_WELCOME_TEMPLATE_ID = "66eeb279-84d5-4807-9305-05fdfb3e5ba1";

/**
 * Welcome email for a newly stored user.
 *
 * `users.store` schedules this after inserting a row, so a mail failure never
 * blocks sign-in. The user row is marked once Resend accepts the message, and
 * the idempotency key makes retries safe (Resend keeps keys for 24h).
 *
 * Configure on the Convex deployment:
 *   pnpm exec convex env set RESEND_API_KEY re_...
 *   pnpm exec convex env set RESEND_FROM_EMAIL "Auth Test <hello@mail.example.com>"
 *
 * Until a domain is verified in Resend, leave `RESEND_FROM_EMAIL` unset: it
 * falls back to `onboarding@resend.dev`, which only delivers to the Resend
 * account owner's address.
 */
export const sendWelcomeEmail = internalAction({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    const user = await ctx.runQuery(internal.users.getForWelcomeEmail, {
      userId,
    });
    if (user === null) {
      return; // Already sent, or the row has no address to send to.
    }

    const apiKey = env.RESEND_API_KEY;
    if (!apiKey) {
      console.warn(
        "RESEND_API_KEY is not set on the Convex deployment; skipping the welcome email. " +
          "Run `pnpm exec convex env set RESEND_API_KEY re_...`.",
      );
      return;
    }

    const resend = new Resend(apiKey);
    const from =
      env.RESEND_FROM_EMAIL ?? "Auth Test <onboarding@resend.dev>";
    const templateId =
      env.RESEND_WELCOME_TEMPLATE_ID ?? DEFAULT_WELCOME_TEMPLATE_ID;
    const name = user.name ?? user.email.split("@")[0];

    const { data, error } = await resend.emails.send(
      {
        from,
        to: [user.email],
        // Subject and bodies come from the published Resend template.
        template: { id: templateId, variables: { NAME: name } },
        tags: [{ name: "category", value: "welcome" }],
      },
      // One key per user, so a retry can never send a second welcome email.
      { idempotencyKey: `welcome-user/${userId}` },
    );

    if (error) {
      console.error("Resend rejected the welcome email:", error);
      return;
    }

    await ctx.runMutation(internal.users.markWelcomeEmailSent, { userId });
    console.log(`Welcome email sent to ${user.email} (id: ${data.id})`);
  },
});
