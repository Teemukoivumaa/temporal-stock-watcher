-- CreateEnum
CREATE TYPE "WatchStatus" AS ENUM ('ACTIVE', 'TRIGGERED', 'COMPLETED', 'STOPPED');

-- CreateTable
CREATE TABLE "StockWatch" (
    "id" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "status" "WatchStatus" NOT NULL DEFAULT 'ACTIVE',
    "targetPrice" DOUBLE PRECISION NOT NULL,
    "currentPrice" DOUBLE PRECISION,
    "stopLoss" DOUBLE PRECISION,
    "trailingStopPercent" DOUBLE PRECISION,
    "peakPrice" DOUBLE PRECISION DEFAULT 0,
    "tradeQuantity" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StockWatch_pkey" PRIMARY KEY ("id")
);
