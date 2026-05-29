import express from 'express';
import { upload } from '../../middleware/multer.js';
import { uploadImage, deleteImage } from '../../controller/user/imageUploadController.js';

const router = express.Router();

// Set folder type for multer
router.use((req, res, next) => {
    req.folderType = 'temp';
    next();
});

// Upload route
router.post('/upload', upload.single('image'), uploadImage);

// Delete route
router.delete('/delete', deleteImage);

export default router;