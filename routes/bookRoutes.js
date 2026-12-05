
import express from "express";

import { verifyToken } from "../middleware/verifyToken.js";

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

// Protected routes
router.post("/", verifyToken, addBook);
router.patch("/:id", verifyToken, editBook);
router.delete("/:id", verifyToken, removeBook);

export default router;
