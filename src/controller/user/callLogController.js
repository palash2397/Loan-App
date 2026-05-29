import prisma from "../../config/prisma.js";
import { ApiResponse } from "../../utils/ApiReponse.js";

// Save call logs User
export const saveCallLogs = async (req, res) => {
  try {
    const { logs } = req.body;
    if (!req.user || !req.user.id) {
      return res.status(401).json(new ApiResponse(401, null, "Unauthorized"));
    }

    if (!logs || !Array.isArray(logs)) {
      return res
        .status(400)
        .json(new ApiResponse(400, null, "`logs` must be a non-empty array"));
    }
    const uid = req.user.id;

    const created = await prisma.callLog.create({
      data: {
        userId: uid,
        logs,
      },
    });

    return res
      .status(200)
      .json(new ApiResponse(201, created, "Call logs saved successfully"));
  } catch (error) {
    console.error("Save call logs error:", error);
    return res
      .status(500)
      .json(new ApiResponse(500, error.message, "Internal server error"));
  }
};

// Get call logs (admin or owner)
export const getCallLogs = async (req, res) => {
  try {
    const queryUserId = req.query.userId ? parseInt(req.query.userId, 10) : null;

    let where;
    if (req.user && req.user.role === "admin") {
      where = queryUserId ? { userId: queryUserId } : undefined;
    } else {
      // ensure authenticated
      if (!req.user || !req.user.id) {
        return res.status(401).json(new ApiResponse(401, null, "Unauthorized"));
      }
      if (queryUserId && req.user.id !== queryUserId) {
        return res.status(403).json(new ApiResponse(403, null, "Forbidden"));
      }
      where = { userId: req.user.id };
    }

    const logs = await prisma.callLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });

    return res.status(200).json(new ApiResponse(200, logs, "Call logs fetched"));
  } catch (error) {
    console.error("Get call logs error:", error);
    return res
      .status(500)
      .json(new ApiResponse(500, null, "Failed to fetch call logs"));
  }
};

// Delete a calllog by id (admin or owner)
export const deleteCallLog = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const record = await prisma.callLog.findUnique({ where: { id } });
    if (!record) return res.status(404).json(new ApiResponse(404, null, "Call log not found"));

    if (req.user.role !== "admin" && req.user.id !== record.userId) {
      return res.status(403).json(new ApiResponse(403, null, "Forbidden"));
    }

    await prisma.callLog.delete({ where: { id } });
    return res.status(200).json(new ApiResponse(200, null, "Call log deleted"));
  } catch (error) {
    console.error("Delete call log error:", error);
    return res.status(500).json(new ApiResponse(500, null, "Delete failed"));
  }
};

export default { saveCallLogs, getCallLogs, deleteCallLog };
