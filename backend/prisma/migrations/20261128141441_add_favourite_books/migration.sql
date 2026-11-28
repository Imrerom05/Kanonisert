-- CreateTable
CREATE TABLE "FavouriteBook" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "workId" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FavouriteBook_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FavouriteBook_userId_idx" ON "FavouriteBook"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "FavouriteBook_userId_position_key" ON "FavouriteBook"("userId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "FavouriteBook_userId_workId_key" ON "FavouriteBook"("userId", "workId");

-- AddForeignKey
ALTER TABLE "FavouriteBook" ADD CONSTRAINT "FavouriteBook_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
