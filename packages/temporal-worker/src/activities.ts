import YahooFinance from "yahoo-finance2";
import TelegramBot from "node-telegram-bot-api";
import { PrismaClient, WatchStatus } from "@prisma/client";

const prisma = new PrismaClient();

const token = process.env.TELEGRAM_BOT_TOKEN;
const chatId = process.env.TELEGRAM_CHAT_ID;
// Create a bot that uses 'polling' to fetch new updates only if we were building a bot to respond.
// Since we only send messages, we don't strictly need polling, but we need the instance.
const bot = token ? new TelegramBot(token, { polling: false }) : null;

const yahooFinance = new YahooFinance({ suppressNotices: ["yahooSurvey"] });

export async function checkStockPrice(
  symbol: string,
): Promise<{ price: number; state: string }> {
  // throw new Error("Simulated error in checkStockPrice");
  
  const quote = await yahooFinance.quote(symbol);
  const price = quote.regularMarketPrice;

  if (!price) {
    throw new Error(`Could not find price for symbol ${symbol}`);
  }
  console.log(`Checking price for ${symbol}: ${price}`);
  // Use real market state or fallback to REGULAR
  const state = quote.marketState || "REGULAR";
  return { price, state };
}

export async function notifyUser(message: string): Promise<void> {
  if (!bot || !chatId) {
    console.log("Telegram not configured, skipping notification:", message);
    return;
  }
  await bot.sendMessage(chatId, message);
}

export async function executeTrade(
  symbol: string,
  quantity: number,
  price: number,
): Promise<{ success: boolean; orderId: string; totalCost: number }> {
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
  await new Promise((resolve) => setTimeout(resolve, 1000));

  return {
    success: true,
    orderId,
    totalCost,
  };
}

export async function getActiveWatches() {
  return await prisma.stockWatch.findMany({
    where: { status: WatchStatus.ACTIVE },
  });
}

export async function updateStockStatus(
  id: string,
  currentPrice: number,
  status: WatchStatus,
  peakPrice?: number
) {
  // Update Watch AND Create History
  return await prisma.$transaction([
      prisma.stockWatch.update({
        where: { id },
        data: {
          currentPrice,
          status,
          peakPrice,
        },
      }),
      prisma.stockPriceHistory.create({
          data: {
              watchId: id,
              price: currentPrice
          }
      })
  ]);
}
