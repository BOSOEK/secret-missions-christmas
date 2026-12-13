import { readFile } from "node:fs/promises";
import { join } from "node:path";

/** The logo (src/app/icon.svg) as a data URI, for <img> inside ImageResponse. Server-only. */
export function loadLogoDataUri(): Promise<string> {
  return readFile(join(process.cwd(), "src/app/icon.svg"), "utf8").then(
    (svg) => `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`,
  );
}
