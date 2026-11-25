import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PDF downloads (lib/export/render.ts) read pdfkit's data files and the Noto fonts from disk.
  serverExternalPackages: ["pdfkit"],
  outputFileTracingIncludes: {
    "/api/projects/[id]/export": ["./node_modules/pdfkit/js/data/**", "./node_modules/@fontsource/noto-sans*/files/*-{400,700}-normal.woff"],
  },
};

export default nextConfig;
