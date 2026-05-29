-- AlterTable
ALTER TABLE `Admin` MODIFY `resetPasswordOtp` VARCHAR(255) NULL;

-- AlterTable
ALTER TABLE `User` MODIFY `emailVerificationOtp` VARCHAR(255) NULL,
    MODIFY `resetPasswordOtp` VARCHAR(255) NULL;
