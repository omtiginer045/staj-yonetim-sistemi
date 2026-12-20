-- AlterEnum
ALTER TYPE "NotificationEventType" ADD VALUE 'GRADE_ENTERED';

-- AlterTable
ALTER TABLE "demo_samples" ADD COLUMN     "kind" "DocumentKind" NOT NULL DEFAULT 'EK1';

-- AlterTable
ALTER TABLE "internships" ADD COLUMN     "gradedAt" TIMESTAMP(3),
ADD COLUMN     "gradedById" TEXT,
ADD COLUMN     "logbookAcceptedAt" TIMESTAMP(3),
ADD COLUMN     "rejectedPages" INTEGER[];

-- CreateTable
CREATE TABLE "logbook_checks" (
    "id" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "promptVersions" JSONB NOT NULL,
    "pageCount" INTEGER NOT NULL,
    "summary" JSONB NOT NULL,
    "pages" JSONB NOT NULL,
    "lastPage" JSONB NOT NULL,
    "checks" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "logbook_checks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "logbook_checks_documentId_createdAt_idx" ON "logbook_checks"("documentId", "createdAt");

-- AddForeignKey
ALTER TABLE "internships" ADD CONSTRAINT "internships_gradedById_fkey" FOREIGN KEY ("gradedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "logbook_checks" ADD CONSTRAINT "logbook_checks_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;
