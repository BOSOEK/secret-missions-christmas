/** Absolute site origin, used for metadataBase, canonical URLs, sitemap and robots. */
export const SITE_URL = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";

/** Host shown on share images, e.g. "secret-missions-christmas.vercel.app". */
export const SITE_HOST = new URL(SITE_URL).host;
