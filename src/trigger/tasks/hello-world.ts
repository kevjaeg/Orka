import { task, logger } from "@trigger.dev/sdk";

/**
 * Hello-world test task to verify Trigger.dev setup.
 *
 * This task logs a greeting message and returns a success response.
 * Use it to confirm that:
 * 1. The Trigger.dev SDK is correctly installed
 * 2. The project is connected to the EU-region cloud
 * 3. Tasks can be triggered and completed successfully
 */
export const helloWorldTask = task({
  id: "hello-world",
  run: async (payload: { name: string }) => {
    logger.info("Hello world task started", { payload });

    const greeting = `Hello, ${payload.name}! Trigger.dev is working correctly.`;

    logger.info("Task completed successfully", { greeting });

    return { greeting, timestamp: new Date().toISOString() };
  },
});
