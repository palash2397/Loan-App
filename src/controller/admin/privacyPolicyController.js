import { PrismaClient } from "@prisma/client";
import { ApiResponse } from "../../utils/ApiReponse.js";
const prisma = new PrismaClient();

// Create new Privacy Policy
 const createPrivacyPolicy = async (req, res) => {
  try {
    const { content, version } = req.body;  
    if (!content || !version) {
      return res
        .status(400)
        .json(new ApiResponse(400, null, "Content and version are required"));
    }   
    // Set all existing privacy policies to inactive
    await prisma.PrivacyAndPolicys.updateMany({
      where: { isActive: true },
        data: { isActive: false },
    });
    // Create new privacy policy
    const privacyPolicy = await prisma.PrivacyAndPolicys.create({
      data: {   
        content,
        version,
        isActive: true,
        },
    });
    return res
      .status(201)
      .json(
        new ApiResponse(201, privacyPolicy, "Privacy Policy created successfully")
      );
  }
    catch (error) {
    console.error("Error in createPrivacyPolicy:", error);
    return res
      .status(500)
      .json(new ApiResponse(500, null, "Internal server error"));
  }
};

// Get latest active Privacy Policy
 const getActivePrivacyPolicy = async (req, res) => {
  try {
    const privacyPolicy = await prisma.PrivacyAndPolicys.findFirst({
        where: { isActive: true },
    });
    return res
      .status(200)
      .json(new ApiResponse(200, privacyPolicy, "Active Privacy Policy fetched successfully"));
  } catch (error) {
    console.error("Error in getActivePrivacyPolicy:", error);
    return res
      .status(500)
      .json(new ApiResponse(500, null, "Internal server error"));
  }
};
const updatePrivacyPolicy = async (req, res) => {
  try {
    const { id } = req.params;
    const { content, version, isActive } = req.body;

    const privacyPolicy = await prisma.PrivacyAndPolicys.findUnique({
      where: { id: parseInt(id) },
    });

    if (!privacyPolicy) {
      return res
        .status(404)
        .json(new ApiResponse(404, null, "Privacy Policy not found"));
    }

    const updatedPrivacyPolicy = await prisma.PrivacyAndPolicys.update({
      where: { id: parseInt(id) },
      data: {
        content: content || privacyPolicy.content,
        version: version || privacyPolicy.version,
        isActive: isActive !== undefined ? isActive : privacyPolicy.isActive,
      },
    });

    return res
      .status(200)
      .json(new ApiResponse(200, privacyPolicy, "Privacy Policy updated successfully"));
  } catch (error) {
    console.error("Error in updatePrivacyPolicy:", error);
    return res
      .status(500)
      .json(new ApiResponse(500, null, "Internal server error"));
  }
};

export {
  createPrivacyPolicy,
  getActivePrivacyPolicy,
  updatePrivacyPolicy
};
        