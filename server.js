import express from 'express';
import app from './src/app.js';

const PORT = process.env.PORT || 3000;
const serverApp = express();

serverApp.use(app);

serverApp.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});