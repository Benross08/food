let _io = null;

function setIo(io) {
  _io = io;
}

function getIo() {
  return _io;
}

function emitToUser(userId, event, payload = {}) {
  if (!_io || !userId) return;
  _io.to(`user:${userId}`).emit(event, {
    ...payload,
    ts: Date.now(),
  });
}

module.exports = { setIo, getIo, emitToUser };
