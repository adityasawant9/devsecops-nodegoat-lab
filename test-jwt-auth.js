const jwt = require("jsonwebtoken");

function generateToken(user) {
  return jwt.sign({ id: user.id, role: "admin" }, "hardcoded-super-secret-123");
}

module.exports = { generateToken };
