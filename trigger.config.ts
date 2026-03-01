import { defineConfig } from "@trigger.dev/sdk";

/**
 * Trigger.dev v4 configuration.
 *
 * Project region is configured in the Trigger.dev Cloud dashboard (EU).
 * The project ref below links this codebase to the EU-region cloud project.
 *
 * IMPORTANT: Ensure the Trigger.dev project is created in the EU region
 * via the dashboard at https://cloud.trigger.dev before running tasks.
 */
export default defineConfig({
  project: process.env.TRIGGER_PROJECT_ID || "proj_orka",
  runtime: "node",
  dirs: ["./src/trigger"],
  maxDuration: 300, // 5 minutes max per task run
  logLevel: "info",
  retries: {
    enabledInDev: false,
    default: {
      maxAttempts: 3,
      factor: 2,
      minTimeoutInMs: 1000,
      maxTimeoutInMs: 30000,
    },
  },
});
