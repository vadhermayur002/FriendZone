// const express = require("express");
// const router = express.Router();
// const User = require("../models/User");

// /*
//   GET CHAT LIST (ALL USERS EXCEPT ME)
// */
// router.get("/:id", async (req, res) => {
//   try {
//     const users = await User.find(
//       { _id: { $ne: req.params.id } },
//       {
//         password: 0,
//         __v: 0
//       }
//     );

//     res.json(users);
//   } catch (err) {
//     console.error("User list error:", err);
//     res.status(500).json([]);
//   }
// });

// module.exports = router;
