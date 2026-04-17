import express from "express";

import { uploadImage } from "../controllers/upload.controller.js";
import { adminOnly, protect } from "../middleware/auth.middleware.js";
import imageUpload from "../middleware/upload.middleware.js";

const router = express.Router();

router.post("/image", protect, adminOnly, imageUpload.single("image"), uploadImage);

export default router;
