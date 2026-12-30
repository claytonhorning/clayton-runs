import type { NextConfig } from "next";

const config: NextConfig = {
  output: "export", // plain files, served by Cloudflare
  turbopack: { root: import.meta.dirname },
};

export default config;
