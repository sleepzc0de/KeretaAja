-- DropIndex
DROP INDEX "Train_direction_idx";

-- AlterTable
ALTER TABLE "Station" ADD COLUMN     "lines" TEXT[] DEFAULT ARRAY['CIKARANG']::TEXT[];

-- AlterTable
ALTER TABLE "Train" ADD COLUMN     "line" TEXT NOT NULL DEFAULT 'CIKARANG';

-- CreateIndex
CREATE INDEX "Train_line_direction_idx" ON "Train"("line", "direction");
