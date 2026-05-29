import jwt from "jsonwebtoken";
import { ApiResponse } from "../utils/ApiReponse.js";
import prisma from "../config/prisma.js";

export const verifyUser = async (req, res, next) => {
    const authHeader = req.headers.authorization || req.headers.Authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json(new ApiResponse(401, null, "Unauthorized: No token provided"));
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const user = await prisma.user.findUnique({
            where: { id: decoded.id },
            select: {
                id: true,
                email: true,
                fullName: true,
                role: true,
                profileCompleted: true,
                emailVerified: true
            }
        });

        if (!user) {
            return res.status(401).json(new ApiResponse(401, null, "Unauthorized: user not found"));
        }

        req.user = user;
        next();
    } catch (error) {
        console.error("Auth middleware error:", error);
        return res.status(401).json(new ApiResponse(401, null, "Unauthorized: Invalid token"));
    }
};
