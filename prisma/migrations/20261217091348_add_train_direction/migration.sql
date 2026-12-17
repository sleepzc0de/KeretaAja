-- AlterTable
ALTER TABLE "Train" ADD COLUMN     "direction" TEXT NOT NULL DEFAULT 'KE_JAKARTA';

-- CreateIndex
CREATE INDEX "Train_direction_idx" ON "Train"("direction");
