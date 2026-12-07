import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db, account, session, user, verification } from "@/db";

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
    // Anyone can sign in with Google; a new account starts as a pending member
    // until an admin approves it (SRS 6.4). input: false keeps clients from
    // choosing their own role or status.
    additionalFields: {
      role: { type: "string", required: false, defaultValue: "member", input: false },
      status: { type: "string", required: false, defaultValue: "pending", input: false },
    },
  },
  account: {
    // db:seed creates the bootstrap admin before they ever sign in. Their first
    // Google sign-in links to that row by email, and this swaps the placeholder
    // name for their Google name and photo.
    accountLinking: { updateUserInfoOnLink: true },
    // Calendar access (SRS 6.6) stores a long-lived Google refresh token, so
    // tokens are encrypted with BETTER_AUTH_SECRET. Rows saved before this
    // was turned on stay readable: Better Auth only decrypts values that look
    // encrypted.
    encryptOAuthTokens: true,
  },
  onAPIError: { errorURL: "/profile" },
  // nextCookies must be last so it sees cookies set by earlier plugins.
  plugins: [nextCookies()],
});
