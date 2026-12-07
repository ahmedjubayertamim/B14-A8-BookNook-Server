
import express from "express";

import { verifyToken } from "../middleware/verifyToken.js";

import {
  getBooks,
  getMyBooks,
  getBookById,
  addBook,
  editBook,
  removeBook,
} from "../controllers/bookController.js";

const router = express.Router();

// Public routes
router.get("/", getBooks);

// Authenticated routes
// Keep this route before /:id
router.get("/my-books", verifyToken, getMyBooks);

router.post("/", verifyToken, addBook);
router.patch("/:id", verifyToken, editBook);
router.delete("/:id", verifyToken, removeBook);

// Get single book
router.get("/:id", getBookById);

export default router;
