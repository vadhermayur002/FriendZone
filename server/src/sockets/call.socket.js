module.exports = function (io, socket) {

  socket.on("call:start", ({ to, offer, callType }) => {
    io.to(to).emit("call:incoming", {
      from: socket.userId,
      offer,
      callType
    });
  });

  socket.on("call:accept", ({ to, answer }) => {
    io.to(to).emit("call:accepted", {
      from: socket.userId,
      answer
    });
  });

  socket.on("call:ice-candidate", ({ to, candidate }) => {
    io.to(to).emit("call:ice-candidate", {
      from: socket.userId,
      candidate
    });
  });

  socket.on("call:end", ({ to }) => {
    io.to(to).emit("call:ended", { from: socket.userId });
  });

};
