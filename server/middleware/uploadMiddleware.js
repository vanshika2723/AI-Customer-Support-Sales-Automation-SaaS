
const multer = require("multer");
const path = require("path");

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowedTypes = [".pdf", ".txt"];
  const extension = path.extname(file.originalname).toLowerCase();

  if (!allowedTypes.includes(extension)) {
    return cb(new Error("Only PDF and TXT files are allowed."));
  }

  if (
    (extension === ".pdf" && file.mimetype !== "application/pdf") ||
    (extension === ".txt" &&
      !["text/plain", "application/octet-stream"].includes(file.mimetype))
  ) {
    return cb(new Error("Invalid file type."));
  }

  cb(null, true);
};

const uploadKnowledgeFile = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
}).single("file");

module.exports = { uploadKnowledgeFile };
