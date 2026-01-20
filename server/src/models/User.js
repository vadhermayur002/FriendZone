const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

/*
  USER MODEL (FINAL & WHATSAPP READY)
*/

const userSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      default: () =>
        Math.floor(1000000000 + Math.random() * 9000000000).toString()
    },

    fullName: {
      type: String,
      required: true,
      trim: true
    },

    username: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },

    password: {
      type: String,
      required: true,
      select: false   // 🔥 keep this (security)
    },

    profilePic: {
      type: String,
      default: ""
    },

    online: {
      type: Boolean,
      default: false
    },

    lastSeen: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

/* ================= PASSWORD METHODS ================= */

// HASH PASSWORD (REGISTER)
userSchema.methods.setPassword = async function (plainPassword) {
  if (!plainPassword) {
    throw new Error("Password is required");
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(plainPassword, salt);
};

// CHECK PASSWORD (LOGIN)
userSchema.methods.checkPassword = async function (plainPassword) {
  if (!plainPassword || !this.password) {
    return false;
  }

  return bcrypt.compare(plainPassword, this.password);
};

module.exports = mongoose.model("User", userSchema);
