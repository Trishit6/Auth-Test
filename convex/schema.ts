import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    // Stable Clerk identity, `<issuer>|<subject>` from `identity.tokenIdentifier`.
    // Optional so rows created by the old Convex Auth setup still validate.
    tokenIdentifier: v.optional(v.string()),
    name: v.optional(v.string()),
    email: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
    createdAt: v.number(),
    // Set once Resend accepts the welcome email, so it is sent only once.
    welcomeEmailSentAt: v.optional(v.number()),
  }).index("by_tokenIdentifier", ["tokenIdentifier"]),
});
