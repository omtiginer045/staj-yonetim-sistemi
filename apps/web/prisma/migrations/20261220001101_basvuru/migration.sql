-- AlterTable
ALTER TABLE "check_results" ADD COLUMN     "readFields" JSONB;

-- AlterTable
ALTER TABLE "documents" ADD COLUMN     "checkError" TEXT,
ADD COLUMN     "checkStartedAt" TIMESTAMP(3),
ADD COLUMN     "sampleName" TEXT;

-- AlterTable
ALTER TABLE "internships" ADD COLUMN     "companyCity" TEXT,
ADD COLUMN     "companyEmail" TEXT,
ADD COLUMN     "companyPhone" TEXT,
ADD COLUMN     "engineerName" TEXT,
ADD COLUMN     "engineerTitle" TEXT,
ADD COLUMN     "hasObjection" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "submittedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "stored_files" (
    "key" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "data" BYTEA NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stored_files_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "objections" (
    "id" TEXT NOT NULL,
    "internshipId" TEXT NOT NULL,
    "checkResultId" TEXT NOT NULL,
    "item" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "objections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "demo_samples" (
    "id" TEXT NOT NULL,
    "unitId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL,
    "fileName" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "knownErrors" TEXT NOT NULL,
    "uploadedAt" TIMESTAMP(3) NOT NULL,
    "fields" JSONB NOT NULL,
    "storageKey" TEXT NOT NULL,

    CONSTRAINT "demo_samples_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "objections_checkResultId_item_key" ON "objections"("checkResultId", "item");

-- CreateIndex
CREATE UNIQUE INDEX "demo_samples_storageKey_key" ON "demo_samples"("storageKey");

-- CreateIndex
CREATE INDEX "demo_samples_unitId_sortOrder_idx" ON "demo_samples"("unitId", "sortOrder");

-- AddForeignKey
ALTER TABLE "objections" ADD CONSTRAINT "objections_internshipId_fkey" FOREIGN KEY ("internshipId") REFERENCES "internships"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "objections" ADD CONSTRAINT "objections_checkResultId_fkey" FOREIGN KEY ("checkResultId") REFERENCES "check_results"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "demo_samples" ADD CONSTRAINT "demo_samples_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE CASCADE ON UPDATE CASCADE;
