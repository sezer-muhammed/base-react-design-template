import type { NextConfig } from "next";
import { legacyRedirects } from "./src/config/legacy-routes";

const canonicalOrigin = "https://template.sezer.ai";

// Hosts that answer with a 301 to the same path and query on template.sezer.ai: the old Vercel showroom
// domain (once its DNS points here) and the workers.dev preview host.
const redirectedHosts = ["reference.imsezer.com", "srt-template.muhammedsezer12.workers.dev"];

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1", "template.abcine.net"],
  turbopack: {
    root: process.cwd(),
  },
  async redirects() {
    return [
      ...redirectedHosts.map((host) => ({
        source: "/:path*",
        has: [{ type: "host" as const, value: host }],
        destination: `${canonicalOrigin}/:path*`,
        statusCode: 301 as const,
      })),
      ...legacyRedirects(),
    ];
  },
};

export default nextConfig;

// Cloudflare bindings (images, assets) in `next dev`; see https://opennext.js.org/cloudflare/get-started
import("@opennextjs/cloudflare").then((m) => m.initOpenNextCloudflareForDev());
