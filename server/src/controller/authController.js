const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

/*
==================================================
REGISTER CONTROLLER
- Secure password hashing
- Duplicate user check
- WhatsApp-style response
==================================================
*/

exports.register = async (req, res) => {
  try {
    const { fullName, username, password } = req.body;

    /* ================= VALIDATION ================= */
    if (!fullName || !username || !password) {
      return res.status(400).json({
        error: "All fields are required"
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        error: "Password must be at least 6 characters"
      });
    }

    /* ================= CHECK EXISTING USER ================= */
    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res.status(409).json({
        error: "User already exists"
      });
    }

    /* ================= HASH PASSWORD ================= */
    const hashedPassword = await bcrypt.hash(password, 10);

    /* ================= CREATE USER ================= */
    const user = new User({
      fullName,
      username,
      password: hashedPassword
    });

    await user.save();

    /* ================= CREATE TOKEN ================= */
    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET || "SECRET_KEY",
      { expiresIn: "7d" }
    );

    /* ================= RESPONSE ================= */
    res.status(201).json({
      token,
      mongoId: user._id,
      userId: user.userId,
      fullName: user.fullName,
      profilePic: user.profilePic || ""
    });

  } catch (error) {
    console.error("REGISTER ERROR:", error);
    res.status(500).json({
      error: "Registration failed"
    });
  }
};
