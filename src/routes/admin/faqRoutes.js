import express from "express";
import {
  createFAQ,
  updateFAQ,
  deleteFAQ,
  getAllFAQs,
  getFAQById
} from "../../controller/admin/faqManagementController.js";
import { verifyAdmin } from "../../middleware/admin/auth.js";

const router = express.Router();
// Protected admin routes - require admin authentication
router.post("/", verifyAdmin, createFAQ);
router.post("/update", verifyAdmin, updateFAQ);
router.delete("/delete/:id", verifyAdmin, deleteFAQ);


router.get("/", getAllFAQs);
router.get("/:id", getFAQById);

export default router;
