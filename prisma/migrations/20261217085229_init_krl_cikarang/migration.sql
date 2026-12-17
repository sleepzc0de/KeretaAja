-- CreateEnum
CREATE TYPE "ReportStatus" AS ENUM ('AMAN', 'PADAT', 'GANGGUAN');

-- CreateTable
CREATE TABLE "Station" (
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "corridor" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL,

    CONSTRAINT "Station_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "Train" (
    "id" SERIAL NOT NULL,
    "trainNumber" TEXT NOT NULL,
    "relation" TEXT NOT NULL,
    "viaRoute" TEXT NOT NULL,
    "trainSeries" TEXT NOT NULL,
    "carCount" INTEGER NOT NULL,
    "ketCode" TEXT,
    "notes" TEXT,

    CONSTRAINT "Train_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScheduleStop" (
    "id" SERIAL NOT NULL,
    "trainId" INTEGER NOT NULL,
    "stationCode" TEXT NOT NULL,
    "departureTime" TEXT NOT NULL,
    "sortMinutes" INTEGER NOT NULL,
    "stopOrder" INTEGER NOT NULL,

    CONSTRAINT "ScheduleStop_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NetizenReport" (
    "id" TEXT NOT NULL,
    "stationCode" TEXT NOT NULL,
    "trainNumber" TEXT,
    "status" "ReportStatus" NOT NULL DEFAULT 'AMAN',
    "message" VARCHAR(280) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NetizenReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Train_trainNumber_key" ON "Train"("trainNumber");

-- CreateIndex
CREATE INDEX "ScheduleStop_stationCode_sortMinutes_idx" ON "ScheduleStop"("stationCode", "sortMinutes");

-- CreateIndex
CREATE INDEX "ScheduleStop_trainId_stopOrder_idx" ON "ScheduleStop"("trainId", "stopOrder");

-- CreateIndex
CREATE INDEX "NetizenReport_expiresAt_idx" ON "NetizenReport"("expiresAt");

-- CreateIndex
CREATE INDEX "NetizenReport_createdAt_idx" ON "NetizenReport"("createdAt" DESC);

-- AddForeignKey
ALTER TABLE "ScheduleStop" ADD CONSTRAINT "ScheduleStop_trainId_fkey" FOREIGN KEY ("trainId") REFERENCES "Train"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScheduleStop" ADD CONSTRAINT "ScheduleStop_stationCode_fkey" FOREIGN KEY ("stationCode") REFERENCES "Station"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NetizenReport" ADD CONSTRAINT "NetizenReport_stationCode_fkey" FOREIGN KEY ("stationCode") REFERENCES "Station"("code") ON DELETE RESTRICT ON UPDATE CASCADE;
