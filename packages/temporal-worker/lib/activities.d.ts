export declare function checkStockPrice(symbol: string): Promise<{
    price: number;
    state: string;
}>;
export declare function notifyUser(message: string): Promise<void>;
export declare function executeTrade(symbol: string, quantity: number, price: number): Promise<{
    success: boolean;
    orderId: string;
    totalCost: number;
}>;
//# sourceMappingURL=activities.d.ts.map