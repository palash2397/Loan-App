import express from 'express';
import authRoutes from './routes/user/authRoutes.js';
import callLogRoutes from './routes/user/callLogRoutes.js';
import deviceInfoRoutes from './routes/user/deviceInfoRoutes.js';
import imageUploadRoutes from './routes/user/imageUploadRoutes.js';
import feedbackRoutes from './routes/user/feedbackRoutes.js';
import adminAuthRoutes from './routes/admin/authRoutes.js';
import adminFaqRoutes from './routes/admin/faqRoutes.js';
import termsRoutes from './routes/admin/termsRoutes.js';
import privacyPolicyRoute from './routes/admin/privacyPolicyRoute.js';
import cors from 'cors';

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(express.static("public"))

app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'Loan App API' });
});


// User routes
app.use('/api/user', authRoutes);
app.use('/api/user/call-logs', callLogRoutes);
app.use('/api/user/device-info', deviceInfoRoutes);
app.use('/api/user/images', imageUploadRoutes);
app.use('/api/user', feedbackRoutes);
app.use('/api/admin', adminAuthRoutes);
app.use('/api/admin/faqs', adminFaqRoutes);
app.use('/api/admin/terms', termsRoutes);
app.use('/api/admin/privacy', privacyPolicyRoute);


export default app;