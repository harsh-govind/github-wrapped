CREATE TABLE "recap" (
    "developerId" INTEGER NOT NULL,
    "year" INTEGER NOT NULL,
    "data" JSONB NOT NULL,
    "savedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "recap_pkey" PRIMARY KEY ("developerId")
);

ALTER TABLE "recap" ADD CONSTRAINT "recap_developerId_fkey" FOREIGN KEY ("developerId") REFERENCES "developer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
