-- CreateTable
CREATE TABLE "RouteComment" (
    "id" TEXT NOT NULL,
    "trainId" INTEGER NOT NULL,
    "authorTokenHash" TEXT NOT NULL,
    "ipHash" TEXT,
    "displayName" VARCHAR(40),
    "message" VARCHAR(280) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RouteComment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "RouteComment_trainId_createdAt_idx" ON "RouteComment"("trainId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "RouteComment_authorTokenHash_idx" ON "RouteComment"("authorTokenHash");

-- CreateIndex
CREATE INDEX "RouteComment_ipHash_idx" ON "RouteComment"("ipHash");

-- AddForeignKey
ALTER TABLE "RouteComment" ADD CONSTRAINT "RouteComment_trainId_fkey" FOREIGN KEY ("trainId") REFERENCES "Train"("id") ON DELETE CASCADE ON UPDATE CASCADE;
