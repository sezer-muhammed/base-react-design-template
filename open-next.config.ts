// The showroom is prerendered (no ISR), so pages are served read-only from the static assets: no R2 bucket.
// The two API routes (/api/health, /api/ready) are dynamic and run in the Worker.
// See https://opennext.js.org/cloudflare/caching
import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

export default defineCloudflareConfig({
	incrementalCache: staticAssetsIncrementalCache,
	enableCacheInterception: true,
});
