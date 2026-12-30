import type { NextConfig } from "next";

const config: NextConfig = {
  output: "export", // plain files, served by Cloudflare
  turbopack: { root: import.meta.dirname },
  staticPageGenerationTimeout: 300, // the first build downloads every route
};

export default config;
