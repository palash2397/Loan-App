import { PrismaClient } from "@prisma/client";
import { ApiResponse } from "../../utils/ApiReponse.js";
const prisma = new PrismaClient();

// Create new Terms & Conditions
const createTerms = async (req, res) => {
  try {
    const { content, version } = req.body;

    if (!content || !version) {
      return res
        .status(400)
        .json(new ApiResponse(400, null, "Content and version are required"));
    }

    // Set all existing terms to inactive
    await prisma.termsAndConditions.updateMany({
      where: { isActive: true },
      data: { isActive: false },
    });

    // Create new terms
    const terms = await prisma.termsAndConditions.create({
      data: {
        content,
        version,
        isActive: true,
      },
    });

    return res
      .status(201)
      .json(
        new ApiResponse(201, terms, "Terms & Conditions created successfully")
      );
  } catch (error) {
    console.error("Error in createTerms:", error);
    return res
      .status(500)
      .json(new ApiResponse(500, null, "Internal server error"));
  }
};

// Get latest active Terms & Conditions
const getActiveTerms = async (req, res) => {
  try {
    const terms = await prisma.termsAndConditions.findFirst({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
    });

    if (!terms) {
      return res
        .status(404)
        .json(new ApiResponse(404, null, "No active Terms & Conditions found"));
    }

    return res
      .status(200)
      .json(
        new ApiResponse(200, terms, "Terms & Conditions retrieved successfully")
      );
  } catch (error) {
    console.error("Error in getActiveTerms:", error);
    return res
      .status(500)
      .json(new ApiResponse(500, null, "Internal server error"));
  }
};

// Get all Terms & Conditions versions
const getAllTerms = async (req, res) => {
  try {
    const terms = await prisma.termsAndConditions.findMany({
      orderBy: { createdAt: "desc" },
    });

    return res
      .status(200)
      .json(
        new ApiResponse(
          200,
          terms,
          "All Terms & Conditions retrieved successfully"
        )
      );
  } catch (error) {
    console.error("Error in getAllTerms:", error);
    return res
      .status(500)
      .json(new ApiResponse(500, null, "Internal server error"));
  }
};

// Update Terms & Conditions
const updateTerms = async (req, res) => {
  try {
    const { id } = req.params;
    const { content, version, isActive } = req.body;

    const existingTerms = await prisma.termsAndConditions.findUnique({
      where: { id: parseInt(id) },
    });

    if (!existingTerms) {
      return res
        .status(404)
        .json(new ApiResponse(404, null, "Terms & Conditions not found"));
    }

    // If setting this version to active, deactivate all others
    if (isActive) {
      await prisma.termsAndConditions.updateMany({
        where: { isActive: true },
        data: { isActive: false },
      });
    }

    const updatedTerms = await prisma.termsAndConditions.update({
      where: { id: parseInt(id) },
      data: {
        content,
        version,
        isActive: isActive ?? existingTerms.isActive,
      },
    });

    return res
      .status(200)
      .json(
        new ApiResponse(
          200,
          updatedTerms,
          "Terms & Conditions updated successfully"
        )
      );
  } catch (error) {
    console.error("Error in updateTerms:", error);
    return res
      .status(500)
      .json(new ApiResponse(500, null, "Internal server error"));
  }
};

export { createTerms, getActiveTerms, getAllTerms, updateTerms };
