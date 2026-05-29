import prisma from "../../config/prisma.js";
import { ApiResponse } from "../../utils/ApiReponse.js";

const deviceInformation = async (req, res) => {
  try {
    const { deviceInfo } = req.body;
    if (!req.user || !req.user.id) {
      return res.status(401).json(new ApiResponse(401, null, "Unauthorized"));
    }

    if (!deviceInfo || typeof deviceInfo !== "object") {
      return res
        .status(400)
        .json(new ApiResponse(400, null, "`deviceInfo` must be a non-empty array"));
    }
    const uid = req.user.id;

    const created = await prisma.deviceInfomation.create({
      data: {
        userId: uid,
        deviceInfo,
      },
    });

    return res
      .status(200)
      .json(new ApiResponse(201, created, "Device information saved successfully"));
  } catch (error) {
    console.error("Save device information error:", error);
    return res
      .status(500)
      .json(new ApiResponse(500, error.message, "Internal server error"));
  }
};


export {
  deviceInformation,
}