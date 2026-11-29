import type { RequestHandler } from "express";
import prisma from "../lib/prisma.js";
import { hashSessionToken } from "../utils/session.js";

/**
 * Verifies the user's session cookie.
 * Makes the authenticated user ID available through res.locals.userId.
 */
const requireAuth: RequestHandler = async (req, res, next) => {
  try {
    const token = req.cookies?.kanonisert_session;

    if (!token) {
      return res.status(401).json({
        error: "Not authenticated.",
      });
    }

    const tokenHash = hashSessionToken(token);

    const session = await prisma.session.findFirst({
      where: {
        tokenHash,
        expiresAt: {
          gt: new Date(),
        },
      },
      select: {
        userId: true,
      },
    });

    if (!session) {
      return res.status(401).json({
        error: "Session expired or invalid.",
      });
    }

    res.locals.userId = session.userId;
    next();
  } catch (error) {
    console.error("Authentication error:", error);

    return res.status(500).json({
      error: "Could not verify authentication.",
    });
  }
};

export default requireAuth;