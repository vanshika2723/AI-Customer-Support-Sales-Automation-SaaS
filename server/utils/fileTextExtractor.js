
const path = require("path");
const { PDFParse } = require("pdf-parse");

const extractTextFromFile = async (file) => {
  if (!file?.buffer || !file?.originalname) {
    throw new Error("A valid uploaded file is required.");
  }

  const extension = path.extname(file.originalname).toLowerCase();

  let extractedText = "";

  if (extension === ".txt") {
    extractedText = file.buffer.toString("utf8");
  } else if (extension === ".pdf") {
    const parser = new PDFParse({ data: file.buffer });

    try {
      const result = await parser.getText();
      extractedText = result.text || "";
    } finally {
      await parser.destroy();
    }
  } else {
    throw new Error("Only PDF and TXT files are supported.");
  }

  extractedText = extractedText
    .replace(/\u0000/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (!extractedText) {
    throw new Error(
      "No readable text found. Scanned PDFs may require OCR."
    );
  }

  if (extractedText.length > 100000) {
    throw new Error(
      "Extracted text exceeds the 100,000 character limit."
    );
  }

  return extractedText;
};

module.exports = { extractTextFromFile };
