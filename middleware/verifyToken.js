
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

    if (!payload.sub) {
      return res.status(401).json({
        success: false,
        message: "Invalid token payload.",
      });
    }

    req.user = {
      id: payload.sub,
      email: payload.email,
    };

    next();
  } catch (error) {
    if (
      error.code === "ERR_JWKS_TIMEOUT" ||
      error.code === "ERR_JWKS_INVALID" ||
      error.code === "ERR_JWKS_NO_MATCHING_KEY" ||
      error.code === "ERR_JWS_INVALID"
    ) {
      console.error("JWT verification failed:", error.code);
    } else {
      console.error("Authentication verification error:", error.message);
    }

    return res.status(401).json({
      success: false,
      message: "Invalid or expired authentication token.",
    });
  }
};
