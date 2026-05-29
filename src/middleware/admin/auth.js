import jwt from "jsonwebtoken";
import prisma from "../../config/prisma.js";
import { errorHelper } from "../../utils/helpers.js";

export const verifyAdmin = async (req, res, next) => {
    const authHeader = req.headers.authorization || req.headers.Authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return errorHelper(res, null, "Unauthorized: No token provided", 401);
    }

    const token = authHeader.split(" ")[1];
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const admin = await prisma.admin.findUnique({
            where: { id: decoded.id },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                createdAt: true,
                updatedAt: true,
            },
        });
        if (!admin) {
            return errorHelper(res, null, "Unauthorized: Admin not found", 401);
        }
        if (admin.role !== "admin") {
            return errorHelper(res, null, "Forbidden: Not an admin", 403);
        }
        req.user = admin;
        next();
    } catch (error) {
        return errorHelper(res, null, "Unauthorized: Invalid token", 401);
    }
};
