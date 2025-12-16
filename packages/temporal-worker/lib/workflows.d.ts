export declare const setTargetPriceSignal: import("@temporalio/workflow").SignalDefinition<[number], string>;
export declare const approveTradeSignal: import("@temporalio/workflow").SignalDefinition<[], "approveTrade">;
export declare const rejectTradeSignal: import("@temporalio/workflow").SignalDefinition<[], "rejectTrade">;
export declare const getPriceQuery: import("@temporalio/workflow").QueryDefinition<number, [], string>;
export declare const getPendingApprovalQuery: import("@temporalio/workflow").QueryDefinition<boolean, [], string>;
export declare const getStatusQuery: import("@temporalio/workflow").QueryDefinition<{
    symbol: string;
    currentPrice: number;
    targetPrice: number;
    marketState: string;
    peakPrice: number;
    stopLoss: number | null;
    trailingStopPercent: number | null;
    history: {
        timestamp: number;
        price: number;
    }[];
    pendingApproval: boolean;
    tradeQuantity: number | null;
}, [], string>;
export declare function notificationWorkflow(message: string): Promise<void>;
export declare function stockWatcherWorkflow(symbol: string, initialTargetPrice: number, runOnce?: boolean, stopLoss?: number, trailingStopPercent?: number, tradeQuantity?: number): Promise<string>;
//# sourceMappingURL=workflows.d.ts.map