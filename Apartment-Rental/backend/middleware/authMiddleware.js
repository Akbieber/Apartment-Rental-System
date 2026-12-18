
const jwt = require("jsonwebtoken");

function authMiddleware(req, res, next) {
    const token = req.headers.authorization;

    if (!token) {
        return res.status(401).json({
            message: "Access denied. Please login."
        });
    }

    try {
        const actualToken = token.split(" ")[1];

        const verifiedUser = jwt.verify(
            actualToken,
            process.env.JWT_SECRET
        );

        req.user = verifiedUser;

        next();

    } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired token"
        });
    }
}

module.exports = authMiddleware;
