
import "dotenv/config";
import { createRemoteJWKSet, jwtVerify } from "jose";

const jwksUrl = process.env.BETTER_AUTH_JWKS_URL;
const issuer = process.env.BETTER_AUTH_ISSUER;
const audience = process.env.BETTER_AUTH_AUDIENCE;

if (!jwksUrl || !issuer || !audience) {
  throw new Error("Better Auth JWT environment variables are missing.");
}

const JWKS = createRemoteJWKSet(new URL(jwksUrl));

export const verifyToken = async (req, res, next) => {
  try {
    const authorization = req.headers.authorization;

    if (!authorization?.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Token is missing.",
      });
    }

    const token = authorization.slice(7).trim();

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Invalid authorization token.",
      });
    }

    const { payload } = await jwtVerify(token, JWKS, {
      algorithms: ["EdDSA"],
      issuer,
      audience,
    });

    if (!payload.sub || !payload.role) {
      return res.status(401).json({
        success: false,
        message: "Invalid token payload.",
      });
    }

    if (!["admin", "user"].includes(payload.role)) {
      return res.status(403).json({
        success: false,
        message: "Invalid user role.",
      });
    }

    req.user = {
      id: payload.sub,
      email: payload.email,
      name: payload.name,
      role: payload.role,
    };

    next();
  } catch (error) {
    console.error(
      "Authentication verification failed:",
      error.code || error.message
    );

    return res.status(401).json({
      success: false,
      message: "Invalid or expired authentication token.",
    });
  }
};