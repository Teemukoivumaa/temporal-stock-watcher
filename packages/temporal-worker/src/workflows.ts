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

const { checkStockPrice, notifyUser, executeTrade } = proxyActivities<
  typeof activities
>({
  startToCloseTimeout: "10 seconds",
});

export const setTargetPriceSignal = defineSignal<[number]>("setTargetPrice");
export const approveTradeSignal = defineSignal("approveTrade");
export const rejectTradeSignal = defineSignal("rejectTrade");

export const getPriceQuery = defineQuery<number>("getPrice");
export const getPendingApprovalQuery =
  defineQuery<boolean>("getPendingApproval");
export const getStatusQuery = defineQuery<{
  symbol: string;
  currentPrice: number;
  targetPrice: number;
  marketState: string;
  peakPrice: number;
  stopLoss: number | null;
  trailingStopPercent: number | null;
  history: { timestamp: number; price: number }[];
  pendingApproval: boolean;
  tradeQuantity: number | null;
}>("getStatus");

export async function notificationWorkflow(message: string): Promise<void> {
  await notifyUser(message);
}

export async function stockWatcherWorkflow(
  symbol: string,
  initialTargetPrice: number,
  runOnce: boolean = false,
  stopLoss?: number,
  trailingStopPercent?: number,
  tradeQuantity?: number,
): Promise<string> {
  let targetPrice = initialTargetPrice;
  let currentPrice = 0;
  let peakPrice = 0; // Track highest price for trailing stop
  let marketState = "REGULAR"; // Default
  const priceHistory: { timestamp: number; price: number }[] = [];
  let pendingApproval = false;
  let approvalDecision: "approved" | "rejected" | null = null;

  setHandler(setTargetPriceSignal, (newPrice: number) => {
    console.log(`Updating target price from ${targetPrice} to ${newPrice}`);
    targetPrice = newPrice;
  });

  setHandler(approveTradeSignal, () => {
    console.log("Trade approved by user");
    approvalDecision = "approved";
  });

  setHandler(rejectTradeSignal, () => {
    console.log("Trade rejected by user");
    approvalDecision = "rejected";
  });

  setHandler(getPriceQuery, () => {
    return currentPrice;
  });

  setHandler(getPendingApprovalQuery, () => {
    return pendingApproval;
  });

  setHandler(getStatusQuery, () => {
    return {
      symbol,
      currentPrice,
      targetPrice,
      marketState,
      peakPrice,
      stopLoss: stopLoss || null,
      trailingStopPercent: trailingStopPercent || null,
      history: priceHistory,
      pendingApproval,
      tradeQuantity: tradeQuantity || null,
    };
  });

  console.log(
    `Workflow started for ${symbol} with target price of ${targetPrice}. Run once operation? ${runOnce}`,
  );

  while (true) {
    const result = await checkStockPrice(symbol);
    currentPrice = result.price;
    marketState = result.state;

    priceHistory.push({ timestamp: Date.now(), price: currentPrice });
    if (priceHistory.length > 100) {
      priceHistory.shift();
    }

    // Update Peak Price
    if (currentPrice > peakPrice) {
      peakPrice = currentPrice;
    }

    // 1. Target Price Reached
    if (currentPrice >= targetPrice) {
      // If trade quantity is specified, wait for approval
      if (tradeQuantity && tradeQuantity > 0) {
        pendingApproval = true;
        const estimatedCost = currentPrice * tradeQuantity;
        const approvalMessage = `Target price reached for ${symbol}! Current: $${currentPrice.toFixed(2)}. Trade pending approval: ${tradeQuantity} shares (~$${estimatedCost.toFixed(2)})`;
        await executeChild(notificationWorkflow, {
          args: [approvalMessage],
          workflowId: `notif-${symbol}-${Date.now()}`,
        });

        console.log("Waiting for trade approval...");
        // Wait for approval with 5 minute timeout
        const approved = await condition(() => approvalDecision !== null, "5m");
        pendingApproval = false;

        if (!approved || approvalDecision === "rejected") {
          const rejectMessage = `Trade rejected or timed out for ${symbol}`;
          await executeChild(notificationWorkflow, {
            args: [rejectMessage],
            workflowId: `notif-reject-${symbol}-${Date.now()}`,
          });
          return rejectMessage;
        }

        // Execute the trade
        console.log("Executing approved trade...");
        const tradeResult = await executeTrade(
          symbol,
          tradeQuantity,
          currentPrice,
        );
        const successMessage = `Trade executed for ${symbol}! Order ID: ${tradeResult.orderId}, Total: $${tradeResult.totalCost.toFixed(2)}`;
        await executeChild(notificationWorkflow, {
          args: [successMessage],
          workflowId: `notif-success-${symbol}-${Date.now()}`,
        });
        return successMessage;
      } else {
        // No trade quantity, just notify
        const message = `Target price of $${targetPrice} reached for ${symbol}! Current: $${currentPrice.toFixed(2)}`;
        await executeChild(notificationWorkflow, {
          args: [message],
          workflowId: `notif-${symbol}-${Date.now()}`,
        });
        return message;
      }
    }

    // 2. Stop Loss Triggered
    if (stopLoss && currentPrice <= stopLoss) {
      const message = `Stop Loss triggered for ${symbol} at $${currentPrice.toFixed(2)} (Limit: $${stopLoss})`;
      await executeChild(notificationWorkflow, {
        args: [message],
        workflowId: `notif-${symbol}-${Date.now()}`,
      });
      return message;
    }

    // 3. Trailing Stop Triggered
    if (trailingStopPercent && peakPrice > 0) {
      const trailLimit = peakPrice * (1 - trailingStopPercent / 100);
      if (currentPrice <= trailLimit) {
        const message = `Trailing Stop triggered for ${symbol} at $${currentPrice.toFixed(2)} (Peak: $${peakPrice.toFixed(2)}, Drop: ${trailingStopPercent}%)`;
        await executeChild(notificationWorkflow, {
          args: [message],
          workflowId: `notif-${symbol}-${Date.now()}`,
        });
        return message;
      }
    }

    if (runOnce) {
      return `Run once completed for ${symbol}. Current: ${currentPrice}`;
    }

    // Adaptive polling:
    // If market closed: sleep 1 hour
    // If price is far (> 10% away): sleep 1 minute
    // Else: sleep 10 seconds
    let sleepDuration = 10000;

    if (
      marketState === "CLOSED" ||
      marketState === "POST" ||
      marketState === "PRE"
    ) {
      sleepDuration = 3600000; // 1 hour
    } else {
      const diffPercent = Math.abs((targetPrice - currentPrice) / currentPrice);
      if (diffPercent > 0.1) {
        sleepDuration = 60000; // 1 minute
      }
    }

    await sleep(sleepDuration);
  }
}
