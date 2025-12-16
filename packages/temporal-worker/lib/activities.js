"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkStockPrice = checkStockPrice;
exports.notifyUser = notifyUser;
exports.executeTrade = executeTrade;
const yahoo_finance2_1 = __importDefault(require("yahoo-finance2"));
const node_telegram_bot_api_1 = __importDefault(require("node-telegram-bot-api"));
const token = process.env.TELEGRAM_BOT_TOKEN;
const chatId = process.env.TELEGRAM_CHAT_ID;
// Create a bot that uses 'polling' to fetch new updates only if we were building a bot to respond.
// Since we only send messages, we don't strictly need polling, but we need the instance.
const bot = token ? new node_telegram_bot_api_1.default(token, { polling: false }) : null;
const yahooFinance = new yahoo_finance2_1.default({ suppressNotices: ['yahooSurvey'] });
async function checkStockPrice(symbol) {
    const quote = await yahooFinance.quote(symbol);
    const price = quote.regularMarketPrice;
    if (!price) {
        throw new Error(`Could not find price for symbol ${symbol}`);
    }
    console.log(`Checking price for ${symbol}: ${price}`);
    // Use real market state or fallback to REGULAR
    const state = quote.marketState || 'REGULAR';
    return { price, state };
}
async function notifyUser(message) {
    if (!bot || !chatId) {
        console.log('Telegram not configured, skipping notification:', message);
        throw new Error('Telegram not configured!');
    }
    await bot.sendMessage(chatId, message);
}
async function executeTrade(symbol, quantity, price) {
    // Simulated trade execution
    const totalCost = quantity * price;
    const orderId = `ORDER-${symbol}-${Date.now()}`;
    console.log(`[SIMULATED TRADE] Executing trade:
    Symbol: ${symbol}
    Quantity: ${quantity}
    Price: $${price.toFixed(2)}
    Total Cost: $${totalCost.toFixed(2)}
    Order ID: ${orderId}
  `);
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    return {
        success: true,
        orderId,
        totalCost
    };
}
//# sourceMappingURL=activities.js.map