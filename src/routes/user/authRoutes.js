import express from "express";
const router = express.Router();

import {
  registerUser,
  verifyOtp,
  completeProfile,
  resendOtp,
  loginUser,
  forgotPassword,
  resetPassword,
  updateUser,
  changePassword,
  deleteUser,
  getUsers,
  verifyResetOtp,
  getUsersById,
  adminUpdateUser,
  adminChangePassword,
  updateUserProfile,
} from "../../controller/user/authController.js";

import { verifyUser } from "../../middleware/auth.js";
import { upload } from "../../middleware/multer.js";

// =============================================
// NEW OTP-based Registration Flow (Public routes)
// =============================================
router.post("/register", registerUser); // Step 1: Email only
router.post("/verify-otp", verifyOtp); // Step 2: Verify OTP
router.post("/resend-otp", resendOtp); // Resend OTP if needed

// Profile completion (requires token from OTP verification)
router.post("/complete-profile", verifyUser, completeProfile); // Step 3: Complete profile

// =============================================
// Existing routes (Public)
// =============================================
router.post("/login", loginUser);
router.get("/get", getUsers);
router.get("/get/:id", getUsersById);
// Password Reset Flow
router.post("/forgot-password", forgotPassword); // Step 1: Request OTP
router.post("/verify-reset-otp", verifyResetOtp); // Step 2: Verify Reset OTP
router.post("/reset-password", resetPassword); // Step 3: Set new password

router.put("/admin/update/:id", adminUpdateUser);
router.put("/admin/change-password/:id", adminChangePassword);
router.patch("/update-profile", verifyUser, upload.single("image"), updateUserProfile);

// =============================================
// Protected routes (require full authentication + profile completion)
// =============================================
router.put("/update/:id", verifyUser, updateUser);
router.put("/change-password/:id", verifyUser, changePassword);
router.delete("/delete/:id", verifyUser, deleteUser);

export default router;
