
import express from "express";

import { verifyToken } from "../middleware/verifyToken.js";
import { handleImageUpload } from "../middleware/upload.js";
import { uploadBookImage } from "../controllers/uploadController.js";

const router = express.Router();

// Protected image upload route
router.post(
  "/image",
  verifyToken,
  handleImageUpload,
  uploadBookImage
);

export default router;
