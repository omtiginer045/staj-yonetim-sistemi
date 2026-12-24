-- GR-82: kural seti birim bazında ve sürümlü. Var olan ortak maddeler her birime kopyalanır.
ALTER TABLE "units" ADD COLUMN "rulesetVersion" TEXT NOT NULL DEFAULT '1';

DROP INDEX "check_items_number_rulesetVersion_key";
ALTER TABLE "check_items" ADD COLUMN "unitId" TEXT;
INSERT INTO "check_items" ("id", "unitId", "number", "title", "decisionType", "isActive", "rulesetVersion")
SELECT gen_random_uuid()::text, u."id", c."number", c."title", c."decisionType", c."isActive", c."rulesetVersion"
FROM "check_items" c CROSS JOIN "units" u;
DELETE FROM "check_items" WHERE "unitId" IS NULL;
ALTER TABLE "check_items" ALTER COLUMN "unitId" SET NOT NULL;
CREATE UNIQUE INDEX "check_items_unitId_rulesetVersion_number_key" ON "check_items"("unitId", "rulesetVersion", "number");
ALTER TABLE "check_items" ADD CONSTRAINT "check_items_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- GR-81: evrak şablonlarının sürümleri.
CREATE TABLE "form_versions" (
    "id" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "publishedOn" DATE,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "header" JSONB,
    "storageKey" TEXT,
    "fileName" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "form_versions_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "form_versions_documentId_label_key" ON "form_versions"("documentId", "label");
ALTER TABLE "form_versions" ADD CONSTRAINT "form_versions_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "info_documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Kural belgesindeki iki geçerli EK-1 sürümü (src/lib/form-surumleri.ts DEFAULT_VERSIONS ile aynı) ve EK-1A.
INSERT INTO "form_versions" ("id", "documentId", "label", "publishedOn", "header")
SELECT gen_random_uuid()::text, d."id", 'Rev. 00', DATE '2025-03-19',
  '{"documentNo":"KDYS.FR.0296","firstIssue":"2025-03-19","revisionDate":null,"revisionNo":"00","pageNo":"1/1"}'::jsonb
FROM "info_documents" d WHERE d."shortName" = 'EK-1';
INSERT INTO "form_versions" ("id", "documentId", "label", "publishedOn", "header")
SELECT gen_random_uuid()::text, d."id", 'Rev. 01', DATE '2026-07-08',
  '{"documentNo":"KDYS.FR.0296","firstIssue":"2025-03-19","revisionDate":"2026-07-08","revisionNo":"01","pageNo":"1/1"}'::jsonb
FROM "info_documents" d WHERE d."shortName" = 'EK-1';
INSERT INTO "form_versions" ("id", "documentId", "label", "publishedOn")
SELECT gen_random_uuid()::text, d."id", 'Rev. 00', DATE '2025-03-19' FROM "info_documents" d WHERE d."shortName" = 'EK-1A';
