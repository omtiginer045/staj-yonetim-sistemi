-- GR-80, FO-09: akademik takvim ve tatiller birim bazında. Var olan ortak satırlar her birime kopyalanır.
DROP INDEX "academic_calendar_name_key";
DROP INDEX "holidays_name_start_key";

ALTER TABLE "academic_calendar" ADD COLUMN "unitId" TEXT;
ALTER TABLE "holidays" ADD COLUMN "unitId" TEXT;

INSERT INTO "academic_calendar" ("id", "unitId", "name", "springFinalStart", "springFinalEnd", "springMakeupStart", "springMakeupEnd",
  "summerSchoolStart", "summerSchoolEnd", "summerSchoolExamsStart", "summerSchoolExamsEnd", "nextFallStart")
SELECT gen_random_uuid()::text, u."id", c."name", c."springFinalStart", c."springFinalEnd", c."springMakeupStart", c."springMakeupEnd",
  c."summerSchoolStart", c."summerSchoolEnd", c."summerSchoolExamsStart", c."summerSchoolExamsEnd", c."nextFallStart"
FROM "academic_calendar" c CROSS JOIN "units" u;

INSERT INTO "holidays" ("id", "unitId", "name", "start", "end", "halfDay")
SELECT gen_random_uuid()::text, u."id", h."name", h."start", h."end", h."halfDay"
FROM "holidays" h CROSS JOIN "units" u;

DELETE FROM "academic_calendar" WHERE "unitId" IS NULL;
DELETE FROM "holidays" WHERE "unitId" IS NULL;

ALTER TABLE "academic_calendar" ALTER COLUMN "unitId" SET NOT NULL;
ALTER TABLE "holidays" ALTER COLUMN "unitId" SET NOT NULL;

CREATE UNIQUE INDEX "academic_calendar_unitId_name_key" ON "academic_calendar"("unitId", "name");
CREATE UNIQUE INDEX "holidays_unitId_name_start_key" ON "holidays"("unitId", "name", "start");
ALTER TABLE "academic_calendar" ADD CONSTRAINT "academic_calendar_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "holidays" ADD CONSTRAINT "holidays_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "calendar_drafts" (
    "unitId" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "updatedById" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "calendar_drafts_pkey" PRIMARY KEY ("unitId")
);
ALTER TABLE "calendar_drafts" ADD CONSTRAINT "calendar_drafts_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "calendar_drafts" ADD CONSTRAINT "calendar_drafts_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
