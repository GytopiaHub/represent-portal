import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db, account, session, user, verification } from "@/db";
import { acceptInvite, hasInvite } from "@/server/members/invites";

// BETTER_AUTH_SECRET and BETTER_AUTH_URL are read from the environment by Better Auth.
export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { user, session, account, verification },
  }),
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      // Always offer the account picker so a shared device can switch accounts.
      prompt: "select_account",
    },
  },
  user: {
    // Only invited emails can create an account (SRS 6.4). The code ends up in
    // ?error= on the page that started the sign-in. Existing accounts aren't
    // checked here: their status decides what they can open.
    validateUserInfo: async ({ user: info, source }) => {
      if (source.action !== "create-user") return;
      if (info.emailVerified && info.email && (await hasInvite(info.email))) return;
      return { error: "not_invited" };
    },
    // A new account is pending until acceptInvite() links it to its crew row
    // below. input: false keeps clients from choosing their own role or status.
    additionalFields: {
      role: { type: "string", required: false, defaultValue: "member", input: false },
      status: { type: "string", required: false, defaultValue: "pending", input: false },
    },
  },
  account: {
    // db:seed creates the superadmin before they ever sign in. Their first
    // Google sign-in links to that row by email, and this swaps the placeholder
    // name for their Google name and photo.
    accountLinking: { updateUserInfoOnLink: true },
    // Calendar access (SRS 6.6) stores a long-lived Google refresh token, so
    // tokens are encrypted with BETTER_AUTH_SECRET. Rows saved before this
    // was turned on stay readable: Better Auth only decrypts values that look
    // encrypted.
    encryptOAuthTokens: true,
  },
  databaseHooks: {
    // Every sign-in creates a session, so this covers new accounts and ones
    // that existed before they were invited.
    session: { create: { before: async (created) => acceptInvite(created.userId) } },
  },
  onAPIError: { errorURL: "/" },
  // nextCookies must be last so it sees cookies set by earlier plugins.
  plugins: [nextCookies()],
});
