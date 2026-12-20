-- CreateEnum
CREATE TYPE "DispatchStatus" AS ENUM ('SENT', 'NOT_SENT', 'FAILED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "NotificationEventType" ADD VALUE 'COMMISSION_APPROVED';
ALTER TYPE "NotificationEventType" ADD VALUE 'APPROVAL_LETTER';

-- AlterTable
ALTER TABLE "internships" ADD COLUMN     "approvedAt" TIMESTAMP(3),
ADD COLUMN     "approvedById" TEXT,
ADD COLUMN     "fixDocuments" "DocumentKind"[],
ADD COLUMN     "obsConfirmedAt" TIMESTAMP(3),
ADD COLUMN     "rejectedAt" TIMESTAMP(3),
ADD COLUMN     "sgkConfirmedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "office_dispatches" (
    "id" TEXT NOT NULL,
    "unitId" TEXT NOT NULL,
    "sentById" TEXT,
    "recipient" TEXT,
    "method" TEXT NOT NULL,
    "status" "DispatchStatus" NOT NULL,
    "detail" TEXT,
    "fileName" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "office_dispatches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_InternshipToOfficeDispatch" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_InternshipToOfficeDispatch_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE UNIQUE INDEX "office_dispatches_storageKey_key" ON "office_dispatches"("storageKey");

-- CreateIndex
CREATE INDEX "office_dispatches_unitId_createdAt_idx" ON "office_dispatches"("unitId", "createdAt");

-- CreateIndex
CREATE INDEX "_InternshipToOfficeDispatch_B_index" ON "_InternshipToOfficeDispatch"("B");

-- AddForeignKey
ALTER TABLE "internships" ADD CONSTRAINT "internships_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "office_dispatches" ADD CONSTRAINT "office_dispatches_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "office_dispatches" ADD CONSTRAINT "office_dispatches_sentById_fkey" FOREIGN KEY ("sentById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_InternshipToOfficeDispatch" ADD CONSTRAINT "_InternshipToOfficeDispatch_A_fkey" FOREIGN KEY ("A") REFERENCES "internships"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_InternshipToOfficeDispatch" ADD CONSTRAINT "_InternshipToOfficeDispatch_B_fkey" FOREIGN KEY ("B") REFERENCES "office_dispatches"("id") ON DELETE CASCADE ON UPDATE CASCADE;
