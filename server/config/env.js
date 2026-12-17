export function validateEnvironment(env = process.env) {
  const missing = ["MONGODB_URI", "JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET"].filter((key) => !env[key]);
  if (missing.length) throw new Error(`Missing required server configuration: ${missing.join(", ")}`);
  if (env.JWT_ACCESS_SECRET.length < 32 || env.JWT_REFRESH_SECRET.length < 32) {
    throw new Error("JWT signing secrets must each be at least 32 characters long");
  }
  if (env.JWT_ACCESS_SECRET === env.JWT_REFRESH_SECRET) {
    throw new Error("JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different");
  }
  if (env.COOKIE_SAME_SITE === "none" && env.COOKIE_SECURE !== "true") {
    throw new Error("COOKIE_SECURE=true is required when COOKIE_SAME_SITE=none");
  }
}
