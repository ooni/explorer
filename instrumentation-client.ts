// This file configures the initialization of Sentry on the client.
// The added config here will be used whenever a users loads a page in their browser.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from "@sentry/nextjs";
import { initBotId } from "botid/client/core";
import { botIdProtectedRoutes } from "./lib/botid";

Sentry.init({
  enabled: process.env.NODE_ENV === 'production',
  dsn: "https://49af7fff247c445b9a7c98ee21ddfd2f@o155150.ingest.us.sentry.io/1427510",

  // Define how likely traces are sampled. Adjust this value in production, or use tracesSampler for greater control.
  tracesSampleRate: 1,
  // Enable logs to be sent to Sentry
  enableLogs: true,

  // Enable sending user PII (Personally Identifiable Information)
  // https://docs.sentry.io/platforms/javascript/guides/nextjs/configuration/options/#sendDefaultPii
  sendDefaultPii: true,
});

// Vercel BotID: attaches bot-detection headers to requests for the routes
// listed in lib/botid.ts. It is a no-op under `next dev`. It is also skipped in
// e2e runs, where the challenge script (served by Vercel) is unavailable and
// requests to protected routes would fail.
if (!process.env.NEXT_PUBLIC_IS_TEST_ENV) {
  try {
    initBotId({ protect: botIdProtectedRoutes });
  } catch (e) {
    console.error("Failed to initialise BotID", e);
  }
}

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
