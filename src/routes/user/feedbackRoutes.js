import express from "express";
const router = express.Router();

import {
	submitFeedback,
	getMyFeedbacks,
	getAllFeedbacks,
	getFeedbackById,
	updateFeedbackStatus,
	deleteFeedback,
} from "../../controller/user/feedbackController.js";

import { verifyUser } from "../../middleware/auth.js";
import { verifyAdmin } from "../../middleware/admin/auth.js";

// User Routes for submitting feedback and viewing own feedbacks
router.post("/feedback", verifyUser, submitFeedback);
router.get("/feedback/mine", verifyUser, getMyFeedbacks);

// Admin: list all feedbacks, update status, delete
router.get("/feedback", verifyAdmin, getAllFeedbacks);
router.get("/feedback/:id", verifyUser, getFeedbackById); // either admin or owner can access — controller enforces
router.put("/feedback/:id/status", verifyAdmin, updateFeedbackStatus);
router.delete("/feedback/:id", verifyAdmin, deleteFeedback);

export default router;

