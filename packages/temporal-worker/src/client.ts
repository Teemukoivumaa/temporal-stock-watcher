import { Connection, Client } from '@temporalio/client';
import { pollActiveWatchesWorkflow } from './workflows';
import { taskQueueName } from './shared';

async function run() {
  console.log("Connecting to Temporal...");
  const connection = await Connection.connect({ address: 'localhost:7233' });
  const client = new Client({ connection });

  const scheduleId = 'poll-active-watches-schedule';
  const workflowId = 'poll-active-watches-workflow';

  console.log(`Setting up schedule: ${scheduleId}`);

  try {
    // Check if schedule exists, if so, maybe update it?
    // For now, just create if not exists.
    try {
        await client.schedule.getHandle(scheduleId).describe();
        console.log(`Schedule ${scheduleId} already exists.`);
        return;
    } catch (e: any) {
        // Assume not found if error
    }

    await client.schedule.create({
      scheduleId,
      spec: {
        intervals: [{ every: '1m' }],
      },
      action: {
        type: 'startWorkflow',
        workflowType: pollActiveWatchesWorkflow,
        args: [],
        taskQueue: taskQueueName,
        workflowId: workflowId, 
      },
    });
    console.log(`Schedule ${scheduleId} created successfully.`);
  } catch (e) {
    console.error("Failed to create schedule:", e);
    process.exit(1);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
