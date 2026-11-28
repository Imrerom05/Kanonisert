
import { Router } from "express";
import prisma from "../lib/prisma.js";
import requireAuth from "../auth/auth.middleware.js";
import { Prisma } from "@prisma/client";

const router = Router();

// Get all lists belonging to the logged-in user
router.get("/", requireAuth, async (_req, res) => {
    try {
        const lists = await prisma.bookList.findMany({
            where: { userId: res.locals.userId },
            include: {
                items: {
                    orderBy: { position: "asc" },
                },
            },
            orderBy: { createdAt: "desc" },
        });

        return res.json({ lists });
    } catch (error) {
        console.error("Could not fetch book lists:", error);
        return res.status(500).json({ error: "Could not fetch book lists." });
    }
});

// Create a new book list
router.post("/", requireAuth, async (req, res) => {
    try {
        const { title, description, isRanked } = req.body;

        if (
            typeof title !== "string" ||
            title.trim().length === 0 ||
            title.trim().length > 100
        ) {
            return res.status(400).json({
                error: "Title must be between 1 and 100 characters.",
            });
        }

        if (
            description !== undefined &&
            description !== null &&
            (typeof description !== "string" || description.length > 500)
        ) {
            return res.status(400).json({
                error: "Description must be 500 characters or fewer.",
            });
        }

        if (isRanked !== undefined && typeof isRanked !== "boolean") {
            return res.status(400).json({ error: "Invalid ranking setting." });
        }

        const list = await prisma.bookList.create({
            data: {
                userId: res.locals.userId,
                title: title.trim(),
                description: description?.trim() || null,
                isRanked: isRanked ?? false,
            },
            include: { items: true },
        });

        return res.status(201).json({ list });
    } catch (error) {
        console.error("Could not create book list:", error);
        return res.status(500).json({ error: "Could not create book list." });
    }
});

// Delete a book list
router.delete("/:listId", requireAuth, async (req, res) => {
    try {
        const listId = req.params.listId;

        if (typeof listId !== "string") {
            return res.status(400).json({ error: "Invalid list ID." });
        }

        const result = await prisma.bookList.deleteMany({
            where: {
                id: listId,
                userId: res.locals.userId,
            },
        });

        if (result.count === 0) {
            return res.status(404).json({ error: "List not found." });
        }

        return res.json({ message: "Book list deleted." });
    } catch (error) {
        console.error("Could not delete book list:", error);
        return res.status(500).json({ error: "Could not delete book list." });
    }
});

// Update a book list
router.patch("/:listId", requireAuth, async (req, res) => {
    try {
        const listId = req.params.listId;

        if (typeof listId !== "string") {
            return res.status(400).json({ error: "Invalid list ID." });
        }

        const { title, description, isRanked } = req.body;

        if (
            title !== undefined &&
            (typeof title !== "string" ||
                title.trim().length === 0 ||
                title.trim().length > 100)
        ) {
            return res.status(400).json({
                error: "Title must be between 1 and 100 characters.",
            });
        }

        if (
            description !== undefined &&
            description !== null &&
            (typeof description !== "string" || description.length > 500)
        ) {
            return res.status(400).json({
                error: "Description must be 500 characters or fewer.",
            });
        }

        if (isRanked !== undefined && typeof isRanked !== "boolean") {
            return res.status(400).json({ error: "Invalid ranking setting." });
        }

        const result = await prisma.bookList.updateMany({
            where: {
                id: listId,
                userId: res.locals.userId,
            },
            data: {
                ...(title !== undefined && { title: title.trim() }),
                ...(description !== undefined && {
                    description: description?.trim() || null,
                }),
                ...(isRanked !== undefined && { isRanked }),
            },
        });

        if (result.count === 0) {
            return res.status(404).json({ error: "List not found." });
        }

        const list = await prisma.bookList.findUnique({
            where: { id: listId },
            include: {
                items: { orderBy: { position: "asc" } },
            },
        });

        return res.json({ list });
    } catch (error) {
        console.error("Could not update book list:", error);
        return res.status(500).json({ error: "Could not update book list." });
    }
});

// Add a book to a list
router.post("/:listId/items", requireAuth, async (req, res) => {
    try {
        const listId = req.params.listId;
        const workId = Number(req.body.workId);

        if (typeof listId !== "string") {
            return res.status(400).json({ error: "Invalid list ID." });
        }

        if (!Number.isInteger(workId) || workId <= 0) {
            return res.status(400).json({ error: "Invalid book ID." });
        }

        const list = await prisma.bookList.findFirst({
            where: {
                id: listId,
                userId: res.locals.userId,
            },
            include: { items: true },
        });

        if (!list) {
            return res.status(404).json({ error: "List not found." });
        }

        const position =
            list.items.length > 0
                ? Math.max(...list.items.map((item) => item.position)) + 1
                : 1;

        const item = await prisma.bookListItem.create({
            data: { listId, workId, position },
        });

        return res.status(201).json({ item });
    } catch (error) {
        if (
            error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === "P2002"
        ) {
            return res.status(409).json({
                error: "This book is already in the list.",
            });
        }

        console.error("Could not add book to list:", error);
        return res.status(500).json({ error: "Could not add book to list." });
    }
});

// Remove a book from a list and compact the remaining positions
// Remove a book from a list and compact the remaining positions
router.delete("/:listId/items/:itemId", requireAuth, async (req, res) => {
    try {
        const listId = req.params.listId;
        const itemId = req.params.itemId;

        if (typeof listId !== "string" || typeof itemId !== "string") {
            return res.status(400).json({ error: "Invalid list or item ID." });
        }

        const list = await prisma.bookList.findFirst({
            where: {
                id: listId,
                userId: res.locals.userId,
            },
            include: {
                items: { orderBy: { position: "asc" } },
            },
        });

        if (!list) {
            return res.status(404).json({ error: "List not found." });
        }

        if (!list.items.some((item) => item.id === itemId)) {
            return res.status(404).json({
                error: "Book not found in this list.",
            });
        }

        await prisma.$transaction(
            async (tx) => {
                await tx.bookListItem.delete({
                    where: { id: itemId },
                });

                await tx.bookListItem.updateMany({
                    where: { listId },
                    data: { position: { increment: 1000000 } },
                });

                const remainingItems = list.items.filter(
                    (item) => item.id !== itemId
                );

                for (const [index, item] of remainingItems.entries()) {
                    await tx.bookListItem.update({
                        where: { id: item.id },
                        data: { position: index + 1 },
                    });
                }
            },
            {
                maxWait: 10000,
                timeout: 30000,
            }
        );

        return res.json({ message: "Book removed from list." });
    } catch (error) {
        console.error("Could not remove book from list:", error);
        return res.status(500).json({
            error: "Could not remove book from list.",
        });
    }
});

// Reorder books in a list
router.put("/:listId/reorder", requireAuth, async (req, res) => {
    try {
        const listId = req.params.listId;
        const { itemIds } = req.body;

        if (typeof listId !== "string") {
            return res.status(400).json({ error: "Invalid list ID." });
        }

        if (
            !Array.isArray(itemIds) ||
            !itemIds.every((id) => typeof id === "string") ||
            new Set(itemIds).size !== itemIds.length
        ) {
            return res.status(400).json({ error: "Invalid item order." });
        }

        const list = await prisma.bookList.findFirst({
            where: { id: listId, userId: res.locals.userId },
            include: { items: true },
        });

        if (!list) {
            return res.status(404).json({ error: "List not found." });
        }

        const existingIds = new Set(list.items.map((item) => item.id));

        if (
            itemIds.length !== list.items.length ||
            !itemIds.every((id: string) => existingIds.has(id))
        ) {
            return res.status(400).json({
                error: "The order must contain every book in the list exactly once.",
            });
        }

        await prisma.$transaction(async (tx) => {
            await tx.bookListItem.updateMany({
                where: { listId },
                data: { position: { increment: 1000000 } },
            });

            for (const [index, id] of itemIds.entries()) {
                await tx.bookListItem.update({
                    where: { id },
                    data: { position: index + 1 },
                });
            }
        });

        const items = await prisma.bookListItem.findMany({
            where: { listId },
            orderBy: { position: "asc" },
        });

        return res.json({ items });
    } catch (error) {
        console.error("Could not reorder books:", error);
        return res.status(500).json({ error: "Could not reorder books." });
    }
});

export default router;
