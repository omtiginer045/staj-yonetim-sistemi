-- CreateTable
CREATE TABLE "info_steps" (
    "id" TEXT NOT NULL,
    "unitId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "tag" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "actions" TEXT[],
    "warnings" TEXT[],
    "statuses" "InternshipStatus"[],
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "info_steps_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "info_documents" (
    "id" TEXT NOT NULL,
    "unitId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL,
    "shortName" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "formCode" TEXT,
    "version" TEXT,
    "url" TEXT NOT NULL,
    "kinds" "InternshipKind"[],
    "paidOnly" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "info_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "announcements" (
    "id" TEXT NOT NULL,
    "unitId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "announcements_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "info_steps_unitId_number_key" ON "info_steps"("unitId", "number");

-- CreateIndex
CREATE INDEX "info_documents_unitId_sortOrder_idx" ON "info_documents"("unitId", "sortOrder");

-- CreateIndex
CREATE INDEX "announcements_unitId_isPublished_createdAt_idx" ON "announcements"("unitId", "isPublished", "createdAt");

-- AddForeignKey
ALTER TABLE "info_steps" ADD CONSTRAINT "info_steps_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "info_documents" ADD CONSTRAINT "info_documents_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "announcements" ADD CONSTRAINT "announcements_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE CASCADE ON UPDATE CASCADE;
