
import express from "express";

import { verifyToken } from "../middleware/verifyToken.js";
import { requireAdmin } from "../middleware/requireAdmin.js";

import {
  borrowBook,
  getMyBorrows,
  returnBook,
  getAllBorrows,
} from "../controllers/borrowController.js";

const router = express.Router();

// User routes
router.post("/", verifyToken, borrowBook);

router.get("/", verifyToken, getMyBorrows);

router.delete("/:id", verifyToken, returnBook);

// Admin route
router.get("/admin", verifyToken, requireAdmin, getAllBorrows);

export default router;
