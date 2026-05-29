import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";

const successHelper = (res, data, message, status = 200) => {
  res.status(status).json({
    data,
    status: "success",
    message,
  });
};

const hashPassword = async (password) => {
  return await bcrypt.hash(password, 10);
};

const errorHelper = (res, error, message, status = 400) => {
  console.error("Error:", error);
  res.status(status).json({
    error,
    status: "error",
    message: message || "Something went wrong",
  });
};


const generateToken = (user) => {
  const payloadId = user?.id || user?._id;
  return jwt.sign(
    { id: payloadId }, 
    process.env.JWT_SECRET, 
    { expiresIn: "1d" } 
  );
};

const signToken = (data) => {
  return jwt.sign(data, process.env.JWT_SECRET, {
    expiresIn: '30m',
  });
};

export {
  successHelper,
  errorHelper,
  generateToken,
  hashPassword,
  signToken
};
