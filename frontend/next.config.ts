import type { NextConfig } from "next";
import path from "path";
import dotenv from "dotenv";

// Load shared root .env so NEXT_PUBLIC_* vars work seamlessly from D:\Runmark\.env
dotenv.config({ path: path.resolve(__dirname, "../.env") });

const nextConfig: NextConfig = {
  reactStrictMode: true,
};

export default nextConfig;
