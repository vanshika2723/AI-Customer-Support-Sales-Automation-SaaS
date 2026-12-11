
const nodemailer = require("nodemailer");

let transporter;

const getTransporter = () => {
  if (transporter) return transporter;

  if (!process.env.EMAIL_USER || !process.env.EMAIL_APP_PASSWORD) {
    throw new Error("EMAIL_USER or EMAIL_APP_PASSWORD is missing");
  }

  transporter = nodemailer.createTransport({
    service: "gmail",
    pool: true,
    maxConnections: 2,
    maxMessages: 50,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_APP_PASSWORD.replace(/\s/g, ""),
    },
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 20000,
  });

  return transporter;
};

const sendVerificationEmail = async (email, token, fullName) => {
  try {
    console.log("SMTP: Starting email delivery to:", email);

    if (!process.env.CLIENT_URL) {
      throw new Error("CLIENT_URL is missing");
    }

    const mailer = getTransporter();

    const verificationUrl =
      `${process.env.CLIENT_URL.replace(/\/$/, "")}/verify-email?token=${encodeURIComponent(token)}`;

    const info = await mailer.sendMail({
      from: `"VIRELEO Assist" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: "Verify your VIRELEO Assist account",
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px">
          <h2>Welcome to VIRELEO Assist, ${fullName}!</h2>
          <p>Please verify your email address to activate your account.</p>
          <a href="${verificationUrl}"
             style="display:inline-block;padding:12px 22px;background:#7c3aed;color:#fff;text-decoration:none;border-radius:6px">
             Verify Email Address
          </a>
          <p>This link expires in 30 minutes.</p>
          <p>If you did not create this account, please ignore this email.</p>
        </div>
      `,
    });

    console.log("SMTP: Email sent successfully");
    console.log("SMTP: Message ID:", info.messageId);
    console.log("SMTP: Accepted:", info.accepted);
    console.log("SMTP: Rejected:", info.rejected);

    if (!info.accepted || info.accepted.length === 0) {
      throw new Error("SMTP did not accept the recipient address");
    }

    return info;
  } catch (error) {
    console.error("SMTP ERROR CODE:", error.code || "UNKNOWN");
    console.error("SMTP ERROR RESPONSE:", error.response || "No SMTP response");
    console.error("SMTP ERROR MESSAGE:", error.message);

    throw error;
  }
};

module.exports = { sendVerificationEmail };
