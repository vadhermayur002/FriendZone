const mongoose = require("mongoose");

/*
  ============================================
  MESSAGE MODEL – WHATSAPP STYLE (FINAL)
  --------------------------------------------
  ✔ Sent / Delivered / Seen (ticks)
  ✔ Delete for me
  ✔ Delete for everyone
  ✔ Attachments support
  ✔ GLOBAL SAFETY against ObjectId CastError
  ============================================
*/

const messageSchema = new mongoose.Schema(
  {
    /* ============ BASIC ============ */

    from: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    to: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    text: {
      type: String,
      trim: true,
      default: ""
    },

    type: {
      type: String,
      enum: ["private", "group"],
      default: "private"
    },

    /* ============ STATUS / TICKS ============ */

    status: {
      type: String,
      enum: ["sent", "delivered", "seen"],
      default: "sent"
    },

    sentAt: {
      type: Date,
      default: Date.now
    },

    deliveredAt: {
      type: Date,
      default: null
    },

    seenAt: {
      type: Date,
      default: null
    },

    /* ============ DELETE LOGIC ============ */

    deletedForEveryone: {
      type: Boolean,
      default: false
    },

    deletedFor: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
      }
    ],

    /* ============ ATTACHMENTS ============ */

    attachment: {
      type: {
        type: String // image | video | audio | file
      },
      url: {
        type: String
      }
    }
  },
  {
    timestamps: true
  }
);

/* =================================================
   GLOBAL SAFETY NET (VERY IMPORTANT)
   -------------------------------------------------
   If any query accidentally sends:
   from: { _id: ... }
   to:   { _id: ... }

   This middleware auto-fixes it.
   Server will NEVER crash again.
   ================================================= */

messageSchema.pre(/^find/, function (next) {
  const query = this.getQuery();

  if (query.from && typeof query.from === "object") {
    if (query.from._id) {
      query.from = query.from._id;
    }
  }

  if (query.to && typeof query.to === "object") {
    if (query.to._id) {
      query.to = query.to._id;
    }
  }

  next();
});

/* ============ STATUS HELPERS ============ */

// Mark as delivered
messageSchema.methods.markDelivered = function () {
  if (this.status === "sent") {
    this.status = "delivered";
    this.deliveredAt = new Date();
    return this.save();
  }
};

// Mark as seen
messageSchema.methods.markSeen = function () {
  if (this.status !== "seen") {
    this.status = "seen";
    this.seenAt = new Date();
    return this.save();
  }
};

module.exports = mongoose.model("Message", messageSchema);
