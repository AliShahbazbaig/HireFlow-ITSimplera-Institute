/*
  Warnings:

  - You are about to drop the column `resumeURL` on the `Application` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[jobId,applicantId]` on the table `Application` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `resumePath` to the `Application` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Application" DROP COLUMN "resumeURL",
ADD COLUMN     "resumePath" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Application_jobId_applicantId_key" ON "Application"("jobId", "applicantId");
