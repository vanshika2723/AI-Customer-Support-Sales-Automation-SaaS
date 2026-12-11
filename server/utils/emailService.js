const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_APP_PASSWORD,
  },
  connectionTimeout: 15000,
  greetingTimeout: 15000,
  socketTimeout: 20000,
});

const sendVerificationEmail = async (email, token, fullName) => {
  try {
    console.log("SMTP: Starting verification email...");

    await transporter.verify();
    console.log("SMTP: Connection verified successfully");

    const verificationUrl =
      `${process.env.CLIENT_URL}/verify-email?token=${encodeURIComponent(token)}`;

    const info = await transporter.sendMail({
      from: `"VIRELEO Assist" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: "Verify your VIRELEO Assist account",
      html: `
        <h2>Welcome ${fullName}!</h2>
        <p>Verify your VIRELEO Assist account:</p>
        <a href="${verificationUrl}">Verify Email</a>
        <p>Link expires in 30 minutes.</p>
      `,
    });

    console.log("SMTP: Email sent:", info.messageId);
    console.log("SMTP: Accepted:", info.accepted);
    console.log("SMTP: Rejected:", info.rejected);

    return info;
  } catch (error) {
    console.error("SMTP ERROR CODE:", error.code);
    console.error("SMTP ERROR RESPONSE:", error.response);
    console.error("SMTP ERROR MESSAGE:", error.message);
    throw error;
  }
};

module.exports = { sendVerificationEmail };