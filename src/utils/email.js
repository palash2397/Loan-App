import nodemailer from "nodemailer";

const sendEmail = async (to, subject, text) => {
  console.log("📤 Preparing to send email...");
  console.log("To:", to);
  console.log("Subject:", subject);
  console.log("Using SMTP_USER:", process.env.SMTP_USER);

  try {
    const transportOptions = {
      service: "gmail",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
      timeout: 10000,
    };
    
    const disableTlsVerify = process.env.DISABLE_TLS_VERIFY === 'true' || process.env.NODE_ENV !== 'production';
    if (disableTlsVerify) {
      transportOptions.tls = { rejectUnauthorized: false };
      console.warn('⚠️ Nodemailer TLS verification disabled (DISABLE_TLS_VERIFY or non-production). Do not use in production.');
    }

    const transporter = nodemailer.createTransport(transportOptions);

    const info = await transporter.sendMail({
      from: `"Sirl Digital" <${process.env.SMTP_USER}>`,
      to,
      subject,
      text,
    });

    console.log("✅ Email sent successfully: ", info.response);
    return info;
  } catch (error) {
    console.error("❌ Error sending email:", error.message);
    throw error;
  }
};

export default sendEmail;
