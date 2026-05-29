// // controller/user/imageUploadController.js
import { ApiResponse } from "../../utils/ApiReponse.js";
import ossClient from "../../config/ossClient.js";
import fs from "fs";

export const uploadImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json(new ApiResponse(400, null, "No file uploaded"));
    }

    const { path, originalname, mimetype } = req.file;
    const fileStream = fs.createReadStream(path);

    const ossPath = `temp/${Date.now()}-${originalname}`;
    const result = await ossClient.putStream(ossPath, fileStream, {
      headers: { "Content-Type": mimetype }
    });

    fs.unlinkSync(path);

    return res.status(200).json(
      new ApiResponse(200, { url: result.url, ossPath }, "Image uploaded successfully")
    );
  } catch (error) {
    console.error("Upload error:", error);
    return res.status(500).json(new ApiResponse(500, null, "Error uploading image"));
  }
};

export const deleteImage = async (req, res) => {
  try {
    const { ossPath } = req.body;
    if (!ossPath) {
      return res.status(400).json(new ApiResponse(400, null, "OSS path is required"));
    }
    await ossClient.delete(ossPath);
    return res.status(200).json(new ApiResponse(200, null, "Image deleted successfully"));
  } catch (error) {
    console.error("Delete error:", error);
    return res.status(500).json(new ApiResponse(500, null, "Error deleting image"));
  }
};
