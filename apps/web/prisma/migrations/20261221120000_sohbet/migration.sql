-- CreateEnum
CREATE TYPE "KnowledgeSource" AS ENUM ('YONERGE', 'EL_KITABI');

-- CreateEnum
CREATE TYPE "ChatOutcome" AS ENUM ('ANSWERED', 'OFF_TOPIC', 'UNKNOWN', 'CALCULATION', 'STATUS', 'ERROR');

-- CreateEnum
CREATE TYPE "ChatReview" AS ENUM ('PENDING', 'VERIFIED', 'CORRECTED', 'ANSWERED', 'DISMISSED');

-- CreateTable
CREATE TABLE "knowledge_chunks" (
    "id" TEXT NOT NULL,
    "unitId" TEXT NOT NULL,
    "source" "KnowledgeSource" NOT NULL,
    "title" TEXT NOT NULL,
    "page" INTEGER,
    "text" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL,

    CONSTRAINT "knowledge_chunks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chat_questions" (
    "id" TEXT NOT NULL,
    "unitId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "answer" TEXT NOT NULL,
    "modelAnswer" TEXT,
    "note" TEXT,
    "outcome" "ChatOutcome" NOT NULL,
    "sources" JSONB NOT NULL,
    "provider" TEXT,
    "model" TEXT,
    "promptVersion" TEXT,
    "durationMs" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "review" "ChatReview" NOT NULL DEFAULT 'PENDING',
    "reviewedAnswer" TEXT,
    "kbQuestion" TEXT,
    "inKnowledgeBase" BOOLEAN NOT NULL DEFAULT false,
    "showInFaq" BOOLEAN NOT NULL DEFAULT false,
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),

    CONSTRAINT "chat_questions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "knowledge_chunks_unitId_source_sortOrder_key" ON "knowledge_chunks"("unitId", "source", "sortOrder");

-- CreateIndex
CREATE INDEX "chat_questions_unitId_review_createdAt_idx" ON "chat_questions"("unitId", "review", "createdAt");

-- CreateIndex
CREATE INDEX "chat_questions_userId_createdAt_idx" ON "chat_questions"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "chat_questions_unitId_inKnowledgeBase_idx" ON "chat_questions"("unitId", "inKnowledgeBase");

-- AddForeignKey
ALTER TABLE "knowledge_chunks" ADD CONSTRAINT "knowledge_chunks_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_questions" ADD CONSTRAINT "chat_questions_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_questions" ADD CONSTRAINT "chat_questions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_questions" ADD CONSTRAINT "chat_questions_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
