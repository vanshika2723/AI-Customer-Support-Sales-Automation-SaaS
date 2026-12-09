
const cloudinary = require("cloudinary").v2;

const configureCloudinary = () => {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    console.error("Cloudinary configuration is incomplete:", {
      cloudNameLoaded: Boolean(cloudName),
      apiKeyLoaded: Boolean(apiKey),
      apiSecretLoaded: Boolean(apiSecret),
    });

    throw new Error("Cloudinary environment variables are missing.");
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });

  console.log("Cloudinary configured successfully.");
};

configureCloudinary();

module.exports = cloudinary;
