// controller/admin/faqController.js
import { PrismaClient } from "@prisma/client";
import { successHelper, errorHelper } from "../../utils/helpers.js";

const prisma = new PrismaClient();

// Create new FAQ
const createFAQ = async (req, res) => {
  try {
    const { question, answer, category, order } = req.body;

    if (!question || !answer) {
      return errorHelper(res, null, "Question and answer are required", 400);
    }

    const faq = await prisma.fAQ.create({
      data: {
        question,
        answer,
        category: category || "general",
        order: order || 0
      }
    });

    return successHelper(res, faq, "FAQ created successfully", 201);
  } catch (error) {
    return errorHelper(res, error, "Failed to create FAQ");
  }
};

// Update FAQ
const updateFAQ = async (req, res) => {
  try {
    const {updates, id}  = req.body;

    const faq = await prisma.fAQ.update({
      where: { id: parseInt(id) },
      data: updates
    });

    if (!faq) {
      return errorHelper(res, null, "FAQ not found", 404);
    }

    return successHelper(res, faq, "FAQ updated successfully");
  } catch (error) {
    return errorHelper(res, error, "Failed to update FAQ");
  }
};

// Delete FAQ
const deleteFAQ = async (req, res) => {
  try {
    const { id } = req.params;

    const faq = await FAQ.findByIdAndDelete(id);

    if (!faq) {
      return errorHelper(res, null, "FAQ not found", 404);
    }

    return successHelper(res, faq, "FAQ deleted successfully");
  } catch (error) {
    return errorHelper(res, error, "Failed to delete FAQ");
  }
};

// Get all FAQs (for admin management)
const getAllFAQs = async (req, res) => {
  try {
    const faqs = await prisma.fAQ.findMany({
      orderBy: [
        { order: 'asc' },
        { createdAt: 'desc' }
      ]
    });

    return successHelper(res, faqs, "FAQs fetched successfully");
  } catch (error) {
    return errorHelper(res, error, "Failed to fetch FAQs");
  }
};

// Get FAQ by ID
const getFAQById = async (req, res) => {
  try {
    const { id } = req.params;

    const faq = await prisma.fAQ.findUnique({
      where: { id: parseInt(id) }
    });

    if (!faq) {
      return errorHelper(res, null, "FAQ not found", 404);
    }

    return successHelper(res, faq, "FAQ fetched successfully");
  } catch (error) {
    return errorHelper(res, error, "Failed to fetch FAQ");
  }
};

export {
  createFAQ,
  updateFAQ,
  deleteFAQ,
  getAllFAQs,
  getFAQById,
};