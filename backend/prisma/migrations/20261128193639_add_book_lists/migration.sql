-- CreateTable
CREATE TABLE "BookList" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "isRanked" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BookList_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BookListItem" (
    "id" TEXT NOT NULL,
    "listId" TEXT NOT NULL,
    "workId" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BookListItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BookList_userId_idx" ON "BookList"("userId");

-- CreateIndex
CREATE INDEX "BookListItem_listId_idx" ON "BookListItem"("listId");

-- CreateIndex
CREATE UNIQUE INDEX "BookListItem_listId_workId_key" ON "BookListItem"("listId", "workId");

-- CreateIndex
CREATE UNIQUE INDEX "BookListItem_listId_position_key" ON "BookListItem"("listId", "position");

-- AddForeignKey
ALTER TABLE "BookList" ADD CONSTRAINT "BookList_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookListItem" ADD CONSTRAINT "BookListItem_listId_fkey" FOREIGN KEY ("listId") REFERENCES "BookList"("id") ON DELETE CASCADE ON UPDATE CASCADE;
