import { Router } from "express";
import prisma from "../lib/prisma.js";
import requireAuth from "../auth/auth.middleware.js";
import { Prisma } from "@prisma/client";

const router = Router();

// Get the current user's favourite books
router.get("/", requireAuth, async (_req, res) => {
    try {
        const favourites = await prisma.favouriteBook.findMany({
            where: {
                userId: res.locals.userId,
            },
            orderBy: {
                position: "asc",
            },
        });

        return res.json({ favourites });
    } catch (error) {
        console.error("Could not fetch favourite books:", error);

        return res.status(500).json({
            error: "Could not fetch favourite books.",
        });
    }
});


// Add or replace a favourite book
router.put("/:position", requireAuth, async (req, res) => {
    try {
        const position = Number(req.params.position);
        const workId = Number(req.body.workId);

        if (
            !Number.isInteger(position) ||
            position < 1 ||
            position > 4 ||
            !Number.isInteger(workId) ||
            workId <= 0
        ) {
            return res.status(400).json({
                error: "Invalid favourite book position or work ID.",
            });
        }

        const favourite = await prisma.favouriteBook.upsert({
            where: {
                userId_position: {
                    userId: res.locals.userId,
                    position,
                },
            },
            update: {
                workId,
            },
            create: {
                userId: res.locals.userId,
                workId,
                position,
            },
        });

        return res.json({ favourite });
    } catch (error) {
        if (
            error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === "P2002"
        ) {
            return res.status(409).json({
                error: "This book is already in another favourite slot.",
            });
        }

        console.error("Could not save favourite book:", error);

        return res.status(500).json({
            error: "Could not save favourite book.",
        });
    }
});

// Remove a favourite book
router.delete("/:position", requireAuth, async (req, res) => {
  try {
    const position = Number(req.params.position);

    if (
      !Number.isInteger(position) ||
      position < 1 ||
      position > 4
    ) {
      return res.status(400).json({
        error: "Invalid favourite book position.",
      });
    }

    await prisma.favouriteBook.deleteMany({
      where: {
        userId: res.locals.userId,
        position,
      },
    });

    return res.json({
      message: "Favourite book removed.",
    });
  } catch (error) {
    console.error("Could not remove favourite book:", error);

    return res.status(500).json({
      error: "Could not remove favourite book.",
    });
  }
});

    export default router;
