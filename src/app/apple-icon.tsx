import { ImageResponse } from "next/og";
import { THEME } from "@/config/theme";
import { loadLogoDataUri } from "@/lib/logo";

// iOS home screen / some link previews. iOS rounds the corners itself, so fill the square.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default async function AppleIcon() {
  const logo = await loadLogoDataUri();
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: THEME.colors.holly }}>
        <img src={logo} width={180} height={180} alt="" />
      </div>
    ),
    size,
  );
}
