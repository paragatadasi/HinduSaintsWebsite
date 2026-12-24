ALTER TABLE "InstagramItem" ADD COLUMN "videoUrl" TEXT;
ALTER TABLE "InstagramItem" ADD COLUMN "videoStorageKey" TEXT;
ALTER TABLE "InstagramItem" ADD COLUMN "videoWithheld" BOOLEAN NOT NULL DEFAULT false;
