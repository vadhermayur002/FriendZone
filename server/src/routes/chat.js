const express = require("express");
const mongoose = require("mongoose");
const Message = require("../models/Message");

const router = express.Router();

/*
  ============================================
  RECENT CHAT LIST (WHATSAPP STYLE)
  ============================================
*/

router.get("/list/:userId", async (req, res) => {
  try {
    const userId = req.params.userId;

    // 🔒 SAFETY CHECK
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ error: "Invalid user id" });
    }

    const myId = new mongoose.Types.ObjectId(userId);

    const chats = await Message.aggregate([
      {
        $match: {
          $or: [{ from: myId }, { to: myId }]
        }
      },
      { $sort: { createdAt: -1 } },

      {
        $group: {
          _id: {
            $cond: [
              { $eq: ["$from", myId] },
              "$to",
              "$from"
            ]
          },
          lastMessage: { $first: "$text" },
          lastMessageTime: { $first: "$createdAt" }
        }
      },

      /* 🔥 USER DETAILS */
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user"
        }
      },
      { $unwind: "$user" },

      {
        $project: {
          _id: 1,
          lastMessage: 1,
          lastMessageTime: 1,
          fullName: "$user.fullName",
          username: "$user.username",
          profilePic: "$user.profilePic"
        }
      }
    ]);

    res.json(chats);
  } catch (error) {
    console.error("❌ CHAT LIST ERROR:", error);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
