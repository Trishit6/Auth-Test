import { v } from "convex/values";
import { internal } from "./_generated/api";
import {
  internalMutation,
  internalQuery,
  mutation,
  query,
} from "./_generated/server";

/**
 * Create or refresh the app's `users` row for the signed-in Clerk user.
 * Idempotent: safe to call on every mount (including React StrictMode).
 */
export const store = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (identity === null) {
      throw new Error("Called users.store without authentication");
    }

    const fields = {
      tokenIdentifier: identity.tokenIdentifier,
      name: identity.name,
      email: identity.email,
      imageUrl: identity.pictureUrl,
    };

    const existing = await ctx.db
      .query("users")
      .withIndex("by_tokenIdentifier", (q) =>
        q.eq("tokenIdentifier", identity.tokenIdentifier),
      )
      .unique();

    if (existing !== null) {
      await ctx.db.patch(existing._id, fields);
      return existing._id;
    }

    const userId = await ctx.db.insert("users", {
      ...fields,
      createdAt: Date.now(),
    });

    // Send the welcome email out of band so Resend being down or unconfigured
    // can never fail the sign-in flow.
    await ctx.scheduler.runAfter(0, internal.emails.sendWelcomeEmail, {
      userId,
    });

    return userId;
  },
});

/**
 * The app-side user row for the signed-in Clerk user, or `null` while the
 * row hasn't been stored yet (or the caller isn't signed in).
 */
export const viewer = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (identity === null) {
      return null;
    }
    const user = await ctx.db
      .query("users")
      .withIndex("by_tokenIdentifier", (q) =>
        q.eq("tokenIdentifier", identity.tokenIdentifier),
      )
      .unique();
    if (user === null) {
      return null;
    }
    return {
      id: user._id,
      name: user.name ?? null,
      email: user.email ?? null,
      createdAt: user.createdAt,
      welcomeEmailSentAt: user.welcomeEmailSentAt ?? null,
    };
  },
});

/** Address and name for the welcome email, or `null` if it was already sent. */
export const getForWelcomeEmail = internalQuery({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    const user = await ctx.db.get(userId);
    if (
      user === null ||
      user.email === undefined ||
      user.welcomeEmailSentAt !== undefined
    ) {
      return null;
    }
    return { email: user.email, name: user.name ?? null };
  },
});

/** Record that Resend accepted the welcome email. */
export const markWelcomeEmailSent = internalMutation({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    await ctx.db.patch(userId, { welcomeEmailSentAt: Date.now() });
  },
});
