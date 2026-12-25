DROP INDEX "developer_viewedAt_idx";
ALTER TABLE "developer" DROP COLUMN "viewedAt";
DELETE FROM "visit";
ALTER TABLE "visit" DROP COLUMN "watchingId";
ALTER TABLE "visit" ADD COLUMN "isWatching" BOOLEAN NOT NULL DEFAULT false;
