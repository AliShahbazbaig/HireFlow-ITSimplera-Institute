-- CreateEnum
CREATE TYPE "ScreeningRecommendation" AS ENUM ('STRONG_MATCH', 'POSSIBLE_MATCH', 'NOT_A_MATCH');

-- CreateTable
CREATE TABLE "ApplicationScreening" (
    "id" TEXT NOT NULL,
    "applicationId" INTEGER NOT NULL,
    "score" INTEGER NOT NULL,
    "strengths" TEXT[],
    "concerns" TEXT[],
    "summary" TEXT NOT NULL,
    "recommendation" "ScreeningRecommendation" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ApplicationScreening_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ApplicationScreening_applicationId_key" ON "ApplicationScreening"("applicationId");

-- AddForeignKey
ALTER TABLE "ApplicationScreening" ADD CONSTRAINT "ApplicationScreening_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE CASCADE ON UPDATE CASCADE;
