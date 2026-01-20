// const mongoose = require("mongoose");

// /*
//   =====================================
//   GAME MODEL (MULTI-GAME READY)
//   =====================================
//   gameType  : TIC_TAC_TOE | RPS | QUIZ (future)
//   players   : 2 players
//   board     : game state (array)
//   turn      : whose turn (userId)
//   winner    : winner userId or "DRAW"
//   status    : waiting | playing | finished
// */

// const gameSchema = new mongoose.Schema(
//   {
//     gameType: {
//       type: String,
//       required: true,
//       enum: ["TIC_TAC_TOE"],
//     },

//     roomId: {
//       type: String,
//       required: true,
//     },

//     players: [
//       {
//         type: mongoose.Schema.Types.ObjectId,
//         ref: "User",
//         required: true,
//       },
//     ],

//     board: {
//       type: Array,
//       default: ["", "", "", "", "", "", "", "", ""],
//     },

//     turn: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "User",
//     },

//     winner: {
//       type: String,
//       default: null, // userId or "DRAW"
//     },

//     status: {
//       type: String,
//       enum: ["waiting", "playing", "finished"],
//       default: "waiting",
//     },
//   },
//   { timestamps: true }
// );

// module.exports = mongoose.model("Game", gameSchema);
