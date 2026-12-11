
const nodemailer = require("nodemailer");

let transporter;

const getTransporter = () => {
  if (!transporter) {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_APP_PASSWORD) {
      throw new Error("Email credentials missing in environment variables");
    }

    transporter = nodemailer.createTransport({
      service: "gmail",
      pool: true,
      maxConnections: 3,
      maxMessages: 100,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_APP_PASSWORD,
      },
      connectionTimeout: 15000,
      greetingTimeout: 15000,
      socketTimeout: 20000,
    });
  }

  return transporter;
};

const sendVerificationEmail = async (email, token, fullName) => {
  const mailer = getTransporter();

  const clientUrl = process.env.CLIENT_URL;

  if (!clientUrl) {
    throw new Error("CLIENT_URL is missing");
  }

  const verificationUrl =
    `${clientUrl.replace(/\/$/, "")}/verify-email?token=${encodeURIComponent(token)}`;

  const info = await mailer.sendMail({
    from: `"VIRELEO Assist" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: "Verify your VIRELEO Assist account",
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:30px;color:#123047;">
        <h2>Welcome to VIRELEO Assist, ${fullName}!</h2>
        <p>Thank you for creating your account.</p>
        <p>Please verify your email address:</p>
        <a href="${verificationUrl}"
          style="display:inline-block;padding:13px 24px;background:#087E8B;color:white;text-decoration:none;border-radius:6px;">
          Verify Email Address
        </a>
        <p>This verification link expires in 30 minutes.</p>
      </div>
    `,
  });

  console.log("Verification email sent:", info.messageId);

  return info;
};

module.exports = { sendVerificationEmail };
