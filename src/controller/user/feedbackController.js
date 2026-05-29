import prisma from "../../config/prisma.js";
import { ApiResponse } from "../../utils/ApiReponse.js";
import Joi from "joi";
import jwt from "jsonwebtoken";

// Submit feedback (public)
export const submitFeedback = async (req, res) => {
  try {
    const schema = Joi.object({
      email: Joi.string().email().required(),
      subject: Joi.string().max(255).required(),
      message: Joi.string().required(),
    });

    const { error } = schema.validate(req.body);
    if (error)
      return res
        .status(400)
        .json(new ApiResponse(400, null, error.details[0].message));

    let { email, subject, message } = req.body;

    let userId = null;
    try {
      const authHeader = req.headers.authorization || req.headers.Authorization;
      if (authHeader && authHeader.startsWith("Bearer ")) {
        const token = authHeader.split(" ")[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (decoded && decoded.id) {
          userId = decoded.id;
          // if no email provided in body, prefer the authenticated user's email
          if (!email) {
            const u = await prisma.user.findUnique({
              where: { id: userId },
              select: { email: true },
            });
            if (u?.email) email = u.email;
          }
        }
      }
    } catch (e) {
      console.warn("submitFeedback: token parse ignored:", e?.message || e);
      userId = null;
    }

    const data = { email, subject, message };
    if (userId) data.userId = userId;

    const feedback = await prisma.feedback.create({ data });

    return res
      .status(201)
      .json(new ApiResponse(201, feedback, "Feedback submitted successfully"));
  } catch (err) {
    console.error("submitFeedback error:", err);
    return res
      .status(500)
      .json(new ApiResponse(500, null, "Failed to submit feedback"));
  }
};

// Get feedbacks submitted by the authenticated user
export const getMyFeedbacks = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId)
      return res.status(400).json(new ApiResponse(400, null, "Bad request"));

    const feedbacks = await prisma.feedback.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });

    return res
      .status(200)
      .json(new ApiResponse(200, feedbacks, "Feedbacks fetched"));
  } catch (err) {
    console.error("getMyFeedbacks error:", err);
    return res
      .status(500)
      .json(new ApiResponse(500, null, "Failed to fetch feedbacks"));
  }
};

// Admin: get all feedbacks with optional filters (status) and simple pagination
export const getAllFeedbacks = async (req, res) => {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const where = {};
    if (status) where.status = status;

    const take = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));
    const skip = (Math.max(1, parseInt(page, 10) || 1) - 1) * take;

    const [feedbacks, total] = await Promise.all([
      prisma.feedback.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take,
        skip,
      }),
      prisma.feedback.count({ where }),
    ]);

    return res
      .status(200)
      .json(new ApiResponse(200, { feedbacks, total }, "Feedbacks fetched"));
  } catch (err) {
    console.error("getAllFeedbacks error:", err);
    return res
      .status(500)
      .json(new ApiResponse(500, null, "Failed to fetch feedbacks"));
  }
};

// Get single feedback by id — accessible to admin or the user who submitted (by email)
export const getFeedbackById = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id))
      return res.status(400).json(new ApiResponse(400, null, "Invalid id"));

    const feedback = await prisma.feedback.findUnique({ where: { id } });
    if (!feedback)
      return res
        .status(404)
        .json(new ApiResponse(404, null, "Feedback not found"));

    // if requester is admin allow
    if (req.user && req.user.role === "admin") {
      return res
        .status(200)
        .json(new ApiResponse(200, feedback, "Feedback fetched"));
    }

    // For non-admins, prefer matching by userId (if feedback linked to user)
    const requesterId = req.user?.id;
    if (requesterId && feedback.userId && requesterId === feedback.userId) {
      return res
        .status(200)
        .json(new ApiResponse(200, feedback, "Feedback fetched"));
    }

    // Fallback: allow if authenticated user's email matches feedback.email
    const requesterEmail =
      req.user?.email || req.body?.email || req.query?.email;
    if (requesterEmail && requesterEmail === feedback.email) {
      return res
        .status(200)
        .json(new ApiResponse(200, feedback, "Feedback fetched"));
    }

    return res.status(403).json(new ApiResponse(403, null, "Forbidden"));
  } catch (err) {
    console.error("getFeedbackById error:", err);
    return res
      .status(500)
      .json(new ApiResponse(500, null, "Failed to fetch feedback"));
  }
};

// Admin: update feedback status (e.g., pending -> resolved)
export const updateFeedbackStatus = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const schema = Joi.object({ status: Joi.string().max(20).required() });
    const { error } = schema.validate(req.body);
    if (error)
      return res
        .status(400)
        .json(new ApiResponse(400, null, error.details[0].message));

    const status = req.body.status;

    const updated = await prisma.feedback.update({
      where: { id },
      data: { status },
    });

    return res
      .status(200)
      .json(new ApiResponse(200, updated, "Feedback status updated"));
  } catch (err) {
    console.error("updateFeedbackStatus error:", err);
    if (err.code === "P2025")
      return res
        .status(404)
        .json(new ApiResponse(404, null, "Feedback not found"));
    return res
      .status(500)
      .json(new ApiResponse(500, null, "Failed to update status"));
  }
};

// Admin: delete feedback
export const deleteFeedback = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    await prisma.feedback.delete({ where: { id } });
    return res.status(200).json(new ApiResponse(200, null, "Feedback deleted"));
  } catch (err) {
    console.error("deleteFeedback error:", err);
    if (err.code === "P2025")
      return res
        .status(404)
        .json(new ApiResponse(404, null, "Feedback not found"));
    return res
      .status(500)
      .json(new ApiResponse(500, null, "Failed to delete feedback"));
  }
};
