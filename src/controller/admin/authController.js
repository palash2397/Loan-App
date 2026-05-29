import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import {
  successHelper,
  errorHelper,
  hashPassword,
  generateToken,
} from "../../utils/helpers.js";
import { generateOtp, hashOtp } from "../../utils/otp.js";
import sendEmail from "../../utils/email.js";

const prisma = new PrismaClient();

// Register admin
const registerAdmin = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password)
      return errorHelper(res, null, "All fields are required", 400);

    const existingAdmin = await prisma.admin.findUnique({
      where: { email },
    });
    
    if (existingAdmin)
      return errorHelper(res, null, "Email already registered", 400);

    const hashedPassword = await hashPassword(password);
    const newAdmin = await prisma.admin.create({
      data: {
        name,
        email,
        password: hashedPassword,
      },
    });

    const token = generateToken(newAdmin);

    return successHelper(
      res,
      { admin: newAdmin, token },
      "Admin registered successfully",
      201
    );
  } catch (error) {
    console.error(error);
    return errorHelper(res, error, "Admin registration failed", 500);
  }
};

// Login admin
const loginAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return errorHelper(res, null, "Email and password required", 400);

    const admin = await prisma.admin.findUnique({
      where: { email },
    });
    
    if (!admin) return errorHelper(res, null, "Admin not found", 404);

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) return errorHelper(res, null, "Invalid credentials", 401);

    const token = generateToken(admin);
    delete admin.password;

    return successHelper(res, { admin, token }, "Admin login successful");
  } catch (error) {
    return errorHelper(res, error, "Admin login failed", 500);
  }
};

// Change password
const changePassword = async (req, res) => {
  try {
    const { oldPassword, newPassword, confirmNewPassword } = req.body;
    const id = req.user.id;

    if (!oldPassword || !newPassword || !confirmNewPassword) {
      return errorHelper(res, null, "All password fields are required", 400);
    }

    if (newPassword !== confirmNewPassword) {
      return errorHelper(
        res,
        null,
        "New password and confirm password do not match",
        400
      );
    }

    if (oldPassword === newPassword) {
      return errorHelper(
        res,
        null,
        "New password and Old Password must be different",
        400
      );
    }

    const admin = await prisma.admin.findUnique({
      where: { id },
    });
    
    if (!admin) return errorHelper(res, null, "Admin not found", 404);

    const isMatch = await bcrypt.compare(oldPassword, admin.password);
    if (!isMatch) return errorHelper(res, null, "Old password incorrect", 400);

    const hashedNewPassword = await hashPassword(newPassword);
    await prisma.admin.update({
      where: { id },
      data: { password: hashedNewPassword },
    });

    return successHelper(res, null, "Password changed successfully");
  } catch (error) {
    return errorHelper(res, error, "Failed to change password", 500);
  }
};

// Forgot password
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return errorHelper(res, null, "Email is required", 400);

    const admin = await prisma.admin.findUnique({
      where: { email },
    });
    
    if (!admin) return errorHelper(res, null, "Admin not found", 404);

    // Generate OTP
    const otp = generateOtp();
    const hashedOtp = hashOtp(otp);

    // Save OTP + expiry (30 min) to admin
    await prisma.admin.update({
      where: { id: admin.id },
      data: {
        resetPasswordOtp: hashedOtp,
        resetPasswordExpire: new Date(Date.now() + 30 * 60 * 1000),
      },
    });

    // Send OTP via email
    const message = `Your password reset OTP is: ${otp}\n\nIt will expire in 30 minutes.`;
    await sendEmail(admin.email, "Password Reset OTP", message);

    return successHelper(res, null, "OTP sent to email", 200);
  } catch (error) {
    console.error("Error in forgotPassword:", error);
    return errorHelper(res, error, "Failed to send OTP", 500);
  }
};

// Reset password
const resetPassword = async (req, res) => {
  try {
    const { otp, newPassword, confirmNewPassword, email } = req.body;

    if (!otp || !newPassword || !confirmNewPassword) {
      return errorHelper(
        res,
        null,
        "OTP, new password, and confirm password are required",
        400
      );
    }

    if (newPassword !== confirmNewPassword) {
      return errorHelper(res, null, "Passwords do not match", 400);
    }

    const admin = await prisma.admin.findUnique({
      where: { email },
    });
    
    if (!admin) return errorHelper(res, null, "Admin not found", 404);

    // Verify OTP
    const hashedOtp = hashOtp(otp);
    if (
      admin.resetPasswordOtp !== hashedOtp ||
      !admin.resetPasswordExpire ||
      admin.resetPasswordExpire < new Date()
    ) {
      return errorHelper(res, null, "Invalid or expired OTP", 400);
    }

    const hashedNewPassword = await hashPassword(newPassword);
    await prisma.admin.update({
      where: { id: admin.id },
      data: {
        password: hashedNewPassword,
        resetPasswordOtp: null,
        resetPasswordExpire: null,
      },
    });

    return successHelper(res, null, "Password reset successfully", 200);
  } catch (error) {
    console.error("Error in resetPassword:", error);
    return errorHelper(res, error, "Reset password failed", 500);
  }
};

// Get admin details
const getAdminDetails = async (req, res) => {
  try {
    const admin = await prisma.admin.findUnique({
      where: { id: req.user.id },
    });
    return successHelper(res, admin, "Admin details fetched successfully");
  } catch (error) {
    return errorHelper(res, error, "Failed to fetch admin details", 500);
  }
};

// Update admin details
const updateAdminDetails = async (req, res) => {
  try {
    const admin = await prisma.admin.update({
      where: { id: req.user.id },
      data: req.body,
    });
    return successHelper(res, admin, "Admin details updated successfully");
  } catch (error) {
    return errorHelper(res, error, "Failed to update admin details", 500);
  }
};

export {
  registerAdmin,
  loginAdmin,
  changePassword,
  forgotPassword,
  resetPassword,
  getAdminDetails,
  updateAdminDetails,
};
