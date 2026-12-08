
const express = require("express");

const {
  registerUser,
  loginUser,
} = require("../controllers/authController");

const { authLimiter } = require("../middleware/rateLimiter");

const router = express.Router();

// Register with rate limiting
router.post("/register", authLimiter, registerUser);

// Login with rate limiting
router.post("/login", authLimiter, loginUser);

module.exports = router;
