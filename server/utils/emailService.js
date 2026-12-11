
const nodemailer = require("nodemailer");

let transporter;

const getTransporter = () => {
  if (transporter) return transporter;

  if (!process.env.EMAIL_USER || !process.env.EMAIL_APP_PASSWORD) {
    throw new Error("Email SMTP credentials are missing");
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
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
  });

  return transporter;
};

const sendVerificationEmail = async (email, token, fullName) => {
  const mailer = getTransporter();

  const verificationUrl =
    `${process.env.CLIENT_URL}/verify-email?token=${encodeURIComponent(token)}`;

  const mailOptions = {
    from: `"VIRELEO Assist" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: "Verify your VIRELEO Assist account",
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:30px;color:#123047;">
        <h2>Welcome to VIRELEO Assist, ${fullName}!</h2>
        <p>Thank you for creating your account.</p>
        <p>Please verify your email address:</p>
        <a href="${verificationUrl}"
          style="display:inline-block;padding:13px 24px;background:#087E8B;color:#fff;text-decoration:none;border-radius:6px;font-weight:bold;">
          Verify Email Address
        </a>
        <p style="margin-top:24px;">This verification link expires in 30 minutes.</p>
        <p>If you did not create this account, ignore this email.</p>
        <hr style="border:none;border-top:1px solid #eee;margin:25px 0;" />
        <p style="font-size:12px;color:#777;">
          VIRELEO Assist — AI Customer Support & Lead Automation
        </p>
      </div>
    `,
  };

  const info = await mailer.sendMail(mailOptions);

  console.log("Verification email sent:", info.messageId);

  return info;
};

module.exports = { sendVerificationEmail };
