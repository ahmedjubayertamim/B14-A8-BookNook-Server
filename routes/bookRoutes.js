
import express from "express";

import { verifyToken } from "../middleware/verifyToken.js";
import { requireAdmin } from "../middleware/requireAdmin.js";

import {
  getBooks,
  getBookById,
  addBook,
  editBook,
  removeBook,
} from "../controllers/bookController.js";

const router = express.Router();

// Public routes
router.get("/", getBooks);
router.get("/:id", getBookById);

// Admin-only routes
router.post("/", verifyToken, requireAdmin, addBook);
router.patch("/:id", verifyToken, requireAdmin, editBook);
router.delete("/:id", verifyToken, requireAdmin, removeBook);

export default router;