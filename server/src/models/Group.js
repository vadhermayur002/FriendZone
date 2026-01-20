const mongoose = require("mongoose");

/*
  Group Model
  - name        → group ka naam
  - members     → group members (User references)
  - admin       → group admin (creator)
  - createdAt   → group creation time
*/

const groupSchema = new mongoose.Schema(
  {
    // Group name
    name: {
      type: String,
      required: true,
      trim: true
    },

    // Group profile picture
    profilePic: {
      type: String,
      default: ""
    },

    // Group description
    description: {
      type: String,
      default: "",
      maxlength: 500
    },

    // Group members with role (admin/member)
    members: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true
        },
        role: {
          type: String,
          enum: ["admin", "member"],
          default: "member"
        }
      }
    ],

    // Group admin (creator) - kept for quick access
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  {
    timestamps: true // createdAt & updatedAt automatically
  }
);

module.exports = mongoose.model("Group", groupSchema);
