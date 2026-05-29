/*
  Warnings:

  - You are about to drop the column `logs` on the `DeviceInfomation` table. All the data in the column will be lost.
  - Added the required column `deviceInfo` to the `DeviceInfomation` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `DeviceInfomation` DROP COLUMN `logs`,
    ADD COLUMN `deviceInfo` JSON NOT NULL;
