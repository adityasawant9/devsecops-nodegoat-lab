const jwt = require("jsonwebtoken");

function generateToken(user) {
return jwt.sign({ id: user.id, role: "admin" }, process.env.JWT_SECRET);}

module.exports = { generateToken };
