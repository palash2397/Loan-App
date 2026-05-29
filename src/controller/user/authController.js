import prisma from "../../config/prisma.js";
import jwt from "jsonwebtoken";
import Joi from "joi";
import bcrypt from "bcryptjs";

import { ApiResponse } from "../../utils/ApiReponse.js";
import { generateOtp, hashOtp } from "../../utils/otp.js";
import sendEmail from "../../utils/email.js";
import jwt from "jsonwebtoken";
import crypto from "crypto";

const generateToken = (user) => {
  const payload = {
    id: user.id,
    email: user.email,
    role: user.role,
  };
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: "7d" });
};

const USE_TEMP_OTP = true;
const TEMP_OTP_VALUE = "999999";

// Register new user
export const registerUser = async (req, res) => {
  try {
    const { email, password, confirmPassword } = req.body;

    // Validation schema
    const schema = Joi.object({
      email: Joi.string().email().required().messages({
        "string.email": "Please provide a valid email address",
        "any.required": "Email is required",
      }),
      password: Joi.string()
        .min(8)
        .pattern(new RegExp("^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])"))
        .required()
        .messages({
          "string.min": "Password must be at least 8 characters long",
          "string.pattern.base":
            "Password must contain at least one uppercase letter, one lowercase letter, and one number",
          "any.required": "Password is required",
        }),
      confirmPassword: Joi.string()
        .valid(Joi.ref("password"))
        .required()
        .messages({
          "any.only": "Confirm password must match password",
          "any.required": "Confirm password is required",
        }),
    });

    // Validate request data
    const { error } = schema.validate({ email, password, confirmPassword });
    if (error) {
      return res
        .status(400)
        .json(new ApiResponse(400, null, error.details[0].message));
    }

    // Check if user exists and is verified
    const existingUser = await prisma.user.findUnique({ where: { email } });

    if (existingUser?.emailVerified) {
      return res
        .status(400)
        .json(
          new ApiResponse(400, null, "Email already registered and verified")
        );
    }

    // Generate OTP (use temp override in testing)
    const otp = USE_TEMP_OTP ? TEMP_OTP_VALUE : generateOtp();
    const hashedOtp = hashOtp(otp);
    if (USE_TEMP_OTP)
      console.log("Using TEMP OTP (no email will be sent):", otp);
    else console.log("Generated OTP (for testing):", otp);

    // Get latest interest rate
    const latestInterest = await prisma.interest.findFirst({
      orderBy: { effectiveDate: "desc" },
    });
    const defaultInterestRate = latestInterest?.rate || 5; // 5% fallback

    const hashedPassword = await bcrypt.hash(password, 10);

    if (existingUser) {
      // Update existing unverified user
      await prisma.user.update({
        where: { email },
        data: {
          password: hashedPassword,
          emailVerificationOtp: hashedOtp,
          emailVerificationExpire: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes
        },
      });
    } else {
      // Create new user
      await prisma.user.create({
        data: {
          email,
          password: hashedPassword,
          emailVerificationOtp: hashedOtp,
          emailVerificationExpire: new Date(Date.now() + 10 * 60 * 1000),
          emailVerified: false,
          profileCompleted: false,
          interestRate: defaultInterestRate,
        },
      });
    }

    // Send OTP email (skipped in temp OTP mode)
    const message = `Welcome to our platform!\n\nYour email verification OTP is: ${otp}\n\nThis OTP will expire in 10 minutes.\n\nPlease verify your email to continue with your registration and complete your profile.\n\nThank you for joining us!`;

    if (!USE_TEMP_OTP) {
      await sendEmail(email, "Email Verification - OTP", message);
    } else {
      console.log(
        `Skipping sendEmail for ${email} (TEMP OTP mode). OTP: ${otp}`
      );
    }

    return res
      .status(201)
      .json(
        new ApiResponse(
          201,
          { email },
          "Registration successful! OTP sent to your email. Please verify to continue."
        )
      );
  } catch (error) {
    console.error("Registration error:", error);
    return res
      .status(500)
      .json(new ApiResponse(500, null, "Registration failed"));
  }
};

// Verify OTP
export const verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;

    const schema = Joi.object({
      email: Joi.string().email().required(),
      otp: Joi.string().length(6).required(),
    });
    const { error } = schema.validate({ email, otp });
    if (error)
      return res
        .status(400)
        .json(new ApiResponse(400, null, error.details[0].message));

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user)
      return res.status(404).json(new ApiResponse(404, null, "User not found"));

    if (user.emailVerified)
      return res
        .status(400)
        .json(new ApiResponse(400, null, "Email already verified"));

    const hashedOtp = hashOtp(otp);
    if (
      user.emailVerificationOtp !== hashedOtp ||
      !user.emailVerificationExpire ||
      user.emailVerificationExpire.getTime() < Date.now()
    ) {
      return res
        .status(400)
        .json(new ApiResponse(400, null, "Invalid or expired OTP"));
    }

    // Mark verified
    await prisma.user.update({
      where: { email },
      data: {
        emailVerified: true,
        emailVerificationOtp: null,
        emailVerificationExpire: null,
      },
    });

    const updatedUser = await prisma.user.findUnique({ where: { email } });
    const token = generateToken(updatedUser);

    return res.status(200).json(
      new ApiResponse(
        200,
        {
          user: {
            id: updatedUser.id,
            email: updatedUser.email,
            emailVerified: true,
          },
          token,
          nextStep: "complete_profile",
        },
        "Email verified successfully. Please complete your profile."
      )
    );
  } catch (error) {
    console.error("OTP verification error:", error);
    return res
      .status(500)
      .json(new ApiResponse(500, null, "OTP verification failed"));
  }
};

// Complete profile
export const completeProfile = async (req, res) => {
  try {
    const {
      fullName,
      dateOfBirth,
      phoneNumber,
      address,
      country,
      state,
      city,
      postalCode,
      governmentId,
    } = req.body;

    const schema = Joi.object({
      fullName: Joi.string().min(2).max(100).required(),
      dateOfBirth: Joi.date().max("now").required(),
      phoneNumber: Joi.string().min(6).max(20).required(),
      address: Joi.string().min(5).max(255).required(),
      country: Joi.string().min(2).max(50).required(),
      state: Joi.string().min(2).max(50).required(),
      city: Joi.string().min(2).max(50).required(),
      postalCode: Joi.string().min(3).max(20).required(),
      governmentId: Joi.string().required(),
    });

    const { error } = schema.validate(req.body);
    if (error)
      return res
        .status(400)
        .json(new ApiResponse(400, null, error.details[0].message));

    // Get user id from auth middleware
    const id = req.user.id;

    // Update user profile
    const updatedUser = await prisma.user.update({
      where: { id },
      data: {
        fullName,
        dateOfBirth: new Date(dateOfBirth),
        phoneNumber,
        address,
        country,
        state,
        city,
        postalCode,
        governmentId,
        profileCompleted: true,
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        profileCompleted: true,
      },
    });

    return res
      .status(200)
      .json(
        new ApiResponse(200, updatedUser, "Profile completed successfully")
      );
  } catch (error) {
    console.error("Complete profile error:", error);
    return res
      .status(500)
      .json(new ApiResponse(500, null, "Failed to complete profile"));
  }
};

// Resend OTP
export const resendOtp = async (req, res) => {
  try {
    const { email } = req.body;
    const schema = Joi.object({ email: Joi.string().email().required() });
    const { error } = schema.validate({ email });
    if (error)
      return res
        .status(400)
        .json(new ApiResponse(400, null, error.details[0].message));

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user)
      return res.status(404).json(new ApiResponse(404, null, "User not found"));
    if (user.emailVerified)
      return res
        .status(400)
        .json(new ApiResponse(400, null, "Email already verified"));

    const otp = USE_TEMP_OTP ? TEMP_OTP_VALUE : generateOtp();
    const hashedOtp = hashOtp(otp);
    if (USE_TEMP_OTP)
      console.log("Using TEMP OTP (no email will be sent):", otp);

    await prisma.user.update({
      where: { email },
      data: {
        emailVerificationOtp: hashedOtp,
        emailVerificationExpire: new Date(Date.now() + 10 * 60 * 1000),
      },
    });

    const message = `Your new email verification OTP is: ${otp}\n\nIt will expire in 10 minutes.`;
    if (!USE_TEMP_OTP) {
      await sendEmail(email, "Email Verification - New OTP", message);
    } else {
      console.log(
        `Skipping sendEmail for ${email} (TEMP OTP mode). OTP: ${otp}`
      );
    }

    return res
      .status(200)
      .json(new ApiResponse(200, null, "New OTP sent to email"));
  } catch (error) {
    console.error("Resend OTP error:", error);
    return res
      .status(500)
      .json(new ApiResponse(500, null, "Failed to resend OTP"));
  }
};

// Login user
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    const schema = Joi.object({
      email: Joi.string().email().required(),
      password: Joi.string().required(),
    });

    const { error } = schema.validate({ email, password });
    if (error)
      return res
        .status(400)
        .json(new ApiResponse(400, null, error.details[0].message));

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user)
      return res.status(404).json(new ApiResponse(404, null, "User not found"));

    if (!user.emailVerified) {
      return res
        .status(400)
        .json(new ApiResponse(400, null, "Please verify your email first"));
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match)
      return res
        .status(401)
        .json(new ApiResponse(401, null, "Invalid credentials"));

    const token = generateToken(user);
    const userData = {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      profileCompleted: user.profileCompleted,
    };

    return res
      .status(200)
      .json(
        new ApiResponse(200, { user: userData, token }, "Login successful")
      );
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json(new ApiResponse(500, null, "Login failed"));
  }
};

// Step 1: Request password reset OTP (Forgot Password)
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const schema = Joi.object({ email: Joi.string().email().required() });
    const { error } = schema.validate({ email });
    if (error)
      return res
        .status(400)
        .json(new ApiResponse(400, null, error.details[0].message));

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user)
      return res.status(404).json(new ApiResponse(404, null, "User not found"));

    const otp = USE_TEMP_OTP ? TEMP_OTP_VALUE : generateOtp();
    const hashedOtp = hashOtp(otp);
    if (USE_TEMP_OTP)
      console.log("Using TEMP OTP (no email will be sent):", otp);

    await prisma.user.update({
      where: { email },
      data: {
        resetPasswordOtp: hashedOtp,
        resetPasswordExpire: new Date(Date.now() + 10 * 60 * 1000),
      },
    });

    const message = `Your password reset OTP is: ${otp}\n\nIt will expire in 10 minutes.`;
    if (!USE_TEMP_OTP) {
      await sendEmail(email, "Password Reset - OTP", message);
    } else {
      console.log(
        `Skipping sendEmail for ${email} (TEMP OTP mode). OTP: ${otp}`
      );
    }

    return res
      .status(200)
      .json(new ApiResponse(200, { email }, "Password reset OTP sent to email"));
  } catch (error) {
    console.error("Forgot password error:", error);
    return res
      .status(500)
      .json(new ApiResponse(500, null, "Failed to send reset OTP"));
  }
};

// Step 2: Verify reset password OTP
export const verifyResetOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;

    const schema = Joi.object({
      email: Joi.string().email().required(),
      otp: Joi.string().length(6).required(),
    });

    const { error } = schema.validate({ email, otp });
    if (error)
      return res
        .status(400)
        .json(new ApiResponse(400, null, error.details[0].message));

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user)
      return res.status(404).json(new ApiResponse(404, null, "User not found"));

    const hashedOtp = hashOtp(otp);
    if (
      user.resetPasswordOtp !== hashedOtp ||
      !user.resetPasswordExpire ||
      user.resetPasswordExpire.getTime() < Date.now()
    ) {
      return res
        .status(400)
        .json(new ApiResponse(400, null, "Invalid or expired OTP"));
    }
    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');

    await prisma.user.update({
      where: { email },
      data: {
        resetPasswordOtp: hashedResetToken, 
        resetPasswordExpire: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes to reset
      },
    });

    return res.status(200).json(
      new ApiResponse(
        200,
        { 
          email,
          resetToken,
          message: "OTP verified successfully. Please proceed to reset your password."
        },
        "Reset OTP verified successfully"
      )
    );
  } catch (error) {
    console.error("Reset OTP verification error:", error);
    return res
      .status(500)
      .json(new ApiResponse(500, null, "OTP verification failed"));
  }
};

// Step 3: Reset password with new password
export const resetPassword = async (req, res) => {
  try {
    const { email, resetToken, password, confirmPassword } = req.body;
    const schema = Joi.object({
      email: Joi.string().email().required(),
      resetToken: Joi.string().required(),
      password: Joi.string()
        .min(8)
        .pattern(new RegExp("^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])"))
        .required()
        .messages({
          "string.min": "Password must be at least 8 characters long",
          "string.pattern.base": "Password must contain at least one uppercase letter, one lowercase letter, and one number"
        }),
      confirmPassword: Joi.string().valid(Joi.ref("password")).required().messages({
        "any.only": "Confirm password must match password"
      }),
    });
    const { error } = schema.validate({
      email,
      resetToken,
      password,
      confirmPassword,
    });
    if (error)
      return res
        .status(400)
        .json(new ApiResponse(400, null, error.details[0].message));

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user)
      return res.status(404).json(new ApiResponse(404, null, "User not found"));

    // Verify reset token
    const hashedResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    if (
      user.resetPasswordOtp !== hashedResetToken ||
      !user.resetPasswordExpire ||
      user.resetPasswordExpire.getTime() < Date.now()
    ) {
      return res
        .status(400)
        .json(new ApiResponse(400, null, "Invalid or expired reset token"));
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    await prisma.user.update({
      where: { email },
      data: {
        password: hashedPassword,
        resetPasswordOtp: null,
        resetPasswordExpire: null,
      },
    });

    return res
      .status(200)
      .json(new ApiResponse(200, null, "Password reset successful"));
  } catch (error) {
    console.error("Reset password error:", error);
    return res
      .status(500)
      .json(new ApiResponse(500, null, "Password reset failed"));
  }
};

// Update user
export const updateUser = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const updates = { ...req.body };
    if ("password" in updates) delete updates.password;
    if ("role" in updates) delete updates.role;
    if ("interestRate" in updates) delete updates.interestRate;

    const updatedUser = await prisma.user.update({
      where: { id },
      data: updates,
      select: {
        id: true,
        email: true,
        name: true,
        fullName: true,
        profileCompleted: true,
      },
    });

    return res
      .status(200)
      .json(new ApiResponse(200, updatedUser, "User updated successfully"));
  } catch (error) {
    console.error("Update user error:", error);
    if (error.code === "P2025")
      return res.status(404).json(new ApiResponse(404, null, "User not found"));
    return res.status(500).json(new ApiResponse(500, null, "Update failed"));
  }
};

// Change password
export const changePassword = async (req, res) => {
  try {
    const id = req.params.id ? parseInt(req.params.id, 10) : req.user?.id;
    const { oldPassword, newPassword, confirmPassword } = req.body;
    const schema = Joi.object({
      oldPassword: Joi.string().required(),
      newPassword: Joi.string().min(8).required(),
      confirmPassword: Joi.string().valid(Joi.ref("newPassword")).required(),
    });
    const { error } = schema.validate({
      oldPassword,
      newPassword,
      confirmPassword,
    });
    if (error)
      return res
        .status(400)
        .json(new ApiResponse(400, null, error.details[0].message));

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user)
      return res.status(404).json(new ApiResponse(404, null, "User not found"));
    if (!user.password)
      return res
        .status(400)
        .json(new ApiResponse(400, null, "No password set for this user"));

    const match = await bcrypt.compare(oldPassword, user.password);
    if (!match)
      return res
        .status(401)
        .json(new ApiResponse(401, null, "Old password is incorrect"));

    const hashed = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({ where: { id }, data: { password: hashed } });

    return res
      .status(200)
      .json(new ApiResponse(200, null, "Password changed successfully"));
  } catch (error) {
    console.error("Change password error:", error);
    return res
      .status(500)
      .json(new ApiResponse(500, null, "Change password failed"));
  }
};

// Delete user
export const deleteUser = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (req.user.role !== "admin" && req.user.id !== id) {
      return res.status(403).json(new ApiResponse(403, null, "Forbidden"));
    }
    await prisma.user.delete({ where: { id } });
    return res
      .status(200)
      .json(new ApiResponse(200, null, "User deleted successfully"));
  } catch (error) {
    console.error("Delete user error:", error);
    if (error.code === "P2025")
      return res.status(404).json(new ApiResponse(404, null, "User not found"));
    return res.status(500).json(new ApiResponse(500, null, "Delete failed"));
  }
};

// Get all users
export const getUsers = async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        fullName: true,
        profileCompleted: true,
        emailVerified: true,
        createdAt: true,
      },
    });
    return res.status(200).json(new ApiResponse(200, users, "Users fetched"));
  } catch (error) {
    console.error("Get users error:", error);
    return res
      .status(500)
      .json(new ApiResponse(500, null, "Failed to fetch users"));
  }
};

// Get user by ID
export const getUsersById = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        fullName: true,
        profileCompleted: true,
        emailVerified: true,
        createdAt: true,
      },
    });
    if (!user)
      return res.status(404).json(new ApiResponse(404, null, "User not found"));
    return res.status(200).json(new ApiResponse(200, user, "User fetched"));
  } catch (error) {
    console.error("Get user by id error:", error);
    return res
      .status(500)
      .json(new ApiResponse(500, null, "Failed to fetch user"));
  }
};

// Admin update user
export const adminUpdateUser = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const updates = { ...req.body };
    if ("password" in updates) delete updates.password;

    const updated = await prisma.user.update({
      where: { id },
      data: updates,
      select: {
        id: true,
        email: true,
        name: true,
        fullName: true,
      },
    });

    return res
      .status(200)
      .json(new ApiResponse(200, updated, "User updated by admin"));
  } catch (error) {
    console.error("Admin update user error:", error);
    if (error.code === "P2025")
      return res.status(404).json(new ApiResponse(404, null, "User not found"));
    return res
      .status(500)
      .json(new ApiResponse(500, null, "Admin update failed"));
  }
};

// Admin change user password
export const adminChangePassword = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { newPassword, confirmPassword } = req.body;

    const schema = Joi.object({
      newPassword: Joi.string().min(8).required(),
      confirmPassword: Joi.string().valid(Joi.ref("newPassword")).required(),
    });

    const { error } = schema.validate({ newPassword, confirmPassword });
    if (error)
      return res
        .status(400)
        .json(new ApiResponse(400, null, error.details[0].message));

    const hashed = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({ where: { id }, data: { password: hashed } });

    return res
      .status(200)
      .json(new ApiResponse(200, null, "Password changed by admin"));
  } catch (error) {
    console.error("Admin change password error:", error);
    if (error.code === "P2025")
      return res.status(404).json(new ApiResponse(404, null, "User not found"));
    return res
      .status(500)
      .json(new ApiResponse(500, null, "Admin change password failed"));
  }
};

export const updateUserProfile = async (req, res) => {
  try {
    const file = req.file;
    if (!file)
      return res.status(400).json(new ApiResponse(400, {}, "No file uploaded"));

    const ossFileName = `user-profiles/${Date.now()}-${file.originalname}`;
    const result = await client.put(ossFileName, file.path);
    fs.unlinkSync(file.path); // remove temp file

    return res
      .status(201)
      .json(
        new ApiResponse(
          200,
          { imageUrl: result.url },
          "Profile updated successfully"
        )
      );
  } catch (error) {
    console.error("❌ OSS upload error:", error.message);
    return res
      .status(500)
      .json(new ApiResponse(500, {}, "Internal Server Error"));
  }
};
