import {
  proxyActivities,
  sleep,
  executeChild,
  defineSignal,
  defineQuery,
  setHandler,
  condition,
} from "@temporalio/workflow";
import type * as activities from "./activities";

// Define Status Enum compatible with Prisma
export enum WatchStatus {
  ACTIVE = "ACTIVE",
  TRIGGERED = "TRIGGERED",
  COMPLETED = "COMPLETED",
  STOPPED = "STOPPED",
}

// Define Interface compatible with Prisma result
export interface StockWatch {
  id: string;
  symbol: string;
  status: string; // WatchStatus
  targetPrice: number;
  currentPrice: number | null;
  stopLoss: number | null;
  trailingStopPercent: number | null;
  peakPrice: number | null;
  tradeQuantity: number | null;
}

const {
  checkStockPrice,
  notifyUser,
  executeTrade,
  getActiveWatches,
  updateStockStatus,
} = proxyActivities<typeof activities>({
  startToCloseTimeout: "10 seconds",
});

export const setTargetPriceSignal = defineSignal<[number]>("setTargetPrice");
export const approveTradeSignal = defineSignal("approveTrade");
export const rejectTradeSignal = defineSignal("rejectTrade");

// Queries exposed for external handles to query running workflows
export const getPriceQuery = defineQuery<number>("getPrice");
export const getPendingApprovalQuery =
  defineQuery<boolean>("getPendingApproval");

export interface WorkflowStatus {
  symbol: string;
  currentPrice: number | null;
  targetPrice: number;
  marketState: string;
  peakPrice: number | null;
  stopLoss: number | null;
  trailingStopPercent: number | null;
  history: { timestamp: number; price: number }[];
  pendingApproval: boolean;
  tradeQuantity: number | null;
}

export const getStatusQuery = defineQuery<WorkflowStatus>("getStatus");

export async function notificationWorkflow(message: string): Promise<void> {
  await notifyUser(message);
}

export async function tradeApprovalWorkflow(
  watch: StockWatch,
  price: number,
): Promise<void> {
  const estimatedCost = price * (watch.tradeQuantity || 0);
  const message = `Approval needed for ${watch.symbol}. Price: $${price.toFixed(2)}, Qty: ${watch.tradeQuantity}. Cost: ~$${estimatedCost.toFixed(2)}`;

  await executeChild(notificationWorkflow, {
    args: [message],
    workflowId: `notif-approval-${watch.id}-${Date.now()}`,
  });

  let approved = false;
  let answered = false;

  setHandler(approveTradeSignal, () => {
    approved = true;
    answered = true;
    console.log(`Trade approved for ${watch.symbol}`);
  });

  setHandler(rejectTradeSignal, () => {
    approved = false;
    answered = true;
    console.log(`Trade rejected for ${watch.symbol}`);
  });

  // Wait for signal
  console.log(`Waiting for approval for ${watch.id} (${watch.symbol})`);
  await condition(() => answered, "5m");

  if (approved) {
    console.log(`Executing trade for ${watch.symbol}`);
    const tradeParams = {
      symbol: watch.symbol,
      quantity: watch.tradeQuantity!,
      price,
    };
    await executeTrade(
      tradeParams.symbol,
      tradeParams.quantity,
      tradeParams.price,
    );

    // Status COMPLETED
    await updateStockStatus(
      watch.id,
      price,
      WatchStatus.COMPLETED as any,
      watch.peakPrice || 0,
    );

    await executeChild(notificationWorkflow, {
      args: [`Trade Executed for ${watch.symbol}`],
      workflowId: `notif-exec-${watch.id}-${Date.now()}`,
    });
  } else {
    console.log(`Trade rejected/timed out for ${watch.symbol}`);
    // Status STOPPED or keeping TRIGGERED?
    // Usually if rejected we might want to stop or reset?
    // Let's stop it for now.
    await updateStockStatus(
      watch.id,
      price,
      WatchStatus.STOPPED as any,
      watch.peakPrice || 0,
    );

    await executeChild(notificationWorkflow, {
      args: [`Trade Rejected or Timed out for ${watch.symbol}`],
      workflowId: `notif-reject-${watch.id}-${Date.now()}`,
    });
  }
}

export async function pollActiveWatchesWorkflow(): Promise<void> {
  console.log("Polling active watches...");
  const watches = await getActiveWatches();
  console.log(`Found ${watches.length} active watches.`);

  // Process in parallel
  // Use map -> Promise.all to fan out.
  await Promise.all(
    watches.map(async (watch) => {
      try {
        console.log(`Checking ${watch.symbol}...`);
        const { price, state } = await checkStockPrice(watch.symbol);

        // Logic from old workflow
        let newStatus = WatchStatus.ACTIVE;
        let peakPrice = watch.peakPrice || 0;

        if (price > peakPrice) {
          peakPrice = price;
        }

        let triggered = false;
        let message = "";
        let pendingApproval = false;

        // 1. Target Price Reached
        if (price >= watch.targetPrice) {
          if (watch.tradeQuantity && watch.tradeQuantity > 0) {
            // Needs Approval
            triggered = true;
            pendingApproval = true;
            newStatus = WatchStatus.TRIGGERED; // Effectively paused from polling
          } else {
            triggered = true;
            newStatus = WatchStatus.COMPLETED;
            message = `Target price of $${watch.targetPrice} reached for ${watch.symbol}! Current: $${price.toFixed(2)}`;
          }
        }
        // 2. Stop Loss
        else if (watch.stopLoss && price <= watch.stopLoss) {
          triggered = true;
          newStatus = WatchStatus.STOPPED;
          message = `Stop Loss triggered for ${watch.symbol} at $${price.toFixed(2)} (Limit: $${watch.stopLoss})`;
        }
        // 3. Trailing Stop
        else if (watch.trailingStopPercent && peakPrice > 0) {
          const trailLimit = peakPrice * (1 - watch.trailingStopPercent / 100);
          if (price <= trailLimit) {
            triggered = true;
            newStatus = WatchStatus.STOPPED;
            message = `Trailing Stop triggered for ${watch.symbol} at $${price.toFixed(2)} (Peak: $${peakPrice.toFixed(2)})`;
          }
        }

        // Update DB
        // If triggered, we update status.
        // If not triggered, we update price and peakPrice.

        if (triggered) {
          await updateStockStatus(watch.id, price, newStatus as any, peakPrice);
          if (message) {
            await executeChild(notificationWorkflow, {
              args: [message],
              workflowId: `notif-${watch.symbol}-${Date.now()}`,
            });
          }

          if (pendingApproval) {
            await executeChild(tradeApprovalWorkflow, {
              args: [watch, price],
              workflowId: `trade-approval-${watch.id}`,
            });
          }
        } else {
          await updateStockStatus(
            watch.id,
            price,
            WatchStatus.ACTIVE as any,
            peakPrice,
          );
        }
      } catch (e) {
        console.error(
          `Error processing watch ${watch.id} (${watch.symbol}):`,
          e,
        );
      }
    }),
  );
}
