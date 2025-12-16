"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getStatusQuery = exports.getPendingApprovalQuery = exports.getPriceQuery = exports.rejectTradeSignal = exports.approveTradeSignal = exports.setTargetPriceSignal = void 0;
exports.notificationWorkflow = notificationWorkflow;
exports.stockWatcherWorkflow = stockWatcherWorkflow;
const workflow_1 = require("@temporalio/workflow");
const { checkStockPrice, notifyUser, executeTrade } = (0, workflow_1.proxyActivities)({
    startToCloseTimeout: '10 seconds',
});
exports.setTargetPriceSignal = (0, workflow_1.defineSignal)('setTargetPrice');
exports.approveTradeSignal = (0, workflow_1.defineSignal)('approveTrade');
exports.rejectTradeSignal = (0, workflow_1.defineSignal)('rejectTrade');
exports.getPriceQuery = (0, workflow_1.defineQuery)('getPrice');
exports.getPendingApprovalQuery = (0, workflow_1.defineQuery)('getPendingApproval');
exports.getStatusQuery = (0, workflow_1.defineQuery)('getStatus');
async function notificationWorkflow(message) {
    await notifyUser(message);
}
async function stockWatcherWorkflow(symbol, initialTargetPrice, runOnce = false, stopLoss, trailingStopPercent, tradeQuantity) {
    let targetPrice = initialTargetPrice;
    let currentPrice = 0;
    let peakPrice = 0; // Track highest price for trailing stop
    let marketState = 'REGULAR'; // Default
    const priceHistory = [];
    let pendingApproval = false;
    let approvalDecision = null;
    (0, workflow_1.setHandler)(exports.setTargetPriceSignal, (newPrice) => {
        console.log(`Updating target price from ${targetPrice} to ${newPrice}`);
        targetPrice = newPrice;
    });
    (0, workflow_1.setHandler)(exports.approveTradeSignal, () => {
        console.log('Trade approved by user');
        approvalDecision = 'approved';
    });
    (0, workflow_1.setHandler)(exports.rejectTradeSignal, () => {
        console.log('Trade rejected by user');
        approvalDecision = 'rejected';
    });
    (0, workflow_1.setHandler)(exports.getPriceQuery, () => {
        return currentPrice;
    });
    (0, workflow_1.setHandler)(exports.getPendingApprovalQuery, () => {
        return pendingApproval;
    });
    (0, workflow_1.setHandler)(exports.getStatusQuery, () => {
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
            tradeQuantity: tradeQuantity || null
        };
    });
    console.log(`Workflow started for ${symbol} with target price of ${targetPrice}. Run once operation? ${runOnce}`);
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
                await (0, workflow_1.executeChild)(notificationWorkflow, { args: [approvalMessage], workflowId: `notif-${symbol}-${Date.now()}` });
                console.log('Waiting for trade approval...');
                // Wait for approval with 5 minute timeout
                const approved = await (0, workflow_1.condition)(() => approvalDecision !== null, '5m');
                pendingApproval = false;
                if (!approved || approvalDecision === 'rejected') {
                    const rejectMessage = `Trade rejected or timed out for ${symbol}`;
                    await (0, workflow_1.executeChild)(notificationWorkflow, { args: [rejectMessage], workflowId: `notif-reject-${symbol}-${Date.now()}` });
                    return rejectMessage;
                }
                // Execute the trade
                console.log('Executing approved trade...');
                const tradeResult = await executeTrade(symbol, tradeQuantity, currentPrice);
                const successMessage = `Trade executed for ${symbol}! Order ID: ${tradeResult.orderId}, Total: $${tradeResult.totalCost.toFixed(2)}`;
                await (0, workflow_1.executeChild)(notificationWorkflow, { args: [successMessage], workflowId: `notif-success-${symbol}-${Date.now()}` });
                return successMessage;
            }
            else {
                // No trade quantity, just notify
                const message = `Target price of $${targetPrice} reached for ${symbol}! Current: $${currentPrice.toFixed(2)}`;
                await (0, workflow_1.executeChild)(notificationWorkflow, { args: [message], workflowId: `notif-${symbol}-${Date.now()}` });
                return message;
            }
        }
        // 2. Stop Loss Triggered
        if (stopLoss && currentPrice <= stopLoss) {
            const message = `Stop Loss triggered for ${symbol} at $${currentPrice.toFixed(2)} (Limit: $${stopLoss})`;
            await (0, workflow_1.executeChild)(notificationWorkflow, { args: [message], workflowId: `notif-${symbol}-${Date.now()}` });
            return message;
        }
        // 3. Trailing Stop Triggered
        if (trailingStopPercent && peakPrice > 0) {
            const trailLimit = peakPrice * (1 - trailingStopPercent / 100);
            if (currentPrice <= trailLimit) {
                const message = `Trailing Stop triggered for ${symbol} at $${currentPrice.toFixed(2)} (Peak: $${peakPrice.toFixed(2)}, Drop: ${trailingStopPercent}%)`;
                await (0, workflow_1.executeChild)(notificationWorkflow, { args: [message], workflowId: `notif-${symbol}-${Date.now()}` });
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
        if (marketState === 'CLOSED' || marketState === 'POST' || marketState === 'PRE') {
            sleepDuration = 3600000; // 1 hour
        }
        else {
            const diffPercent = Math.abs((targetPrice - currentPrice) / currentPrice);
            if (diffPercent > 0.1) {
                sleepDuration = 60000; // 1 minute
            }
        }
        await (0, workflow_1.sleep)(sleepDuration);
    }
}
//# sourceMappingURL=workflows.js.map