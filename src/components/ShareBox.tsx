"use client";

import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { copyText } from "@/lib/client";
import { THEME } from "@/config/theme";

export function ShareBox({ url, tableName }: { url: string; tableName: string }) {
  const [copied, setCopied] = useState(false);
  const [showQR, setShowQR] = useState(false);
  const canShare = typeof navigator !== "undefined" && !!navigator.share;

  async function copy() {
    if (await copyText(url)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <div className="rounded-3xl bg-white/80 p-4 ring-1 ring-pine/10">
      <p className="mb-3 text-sm font-semibold">Invite the table 👇</p>
      <div className="mb-3 truncate rounded-xl bg-cream px-3 py-2 font-mono text-sm">{url.replace(/^https?:\/\//, "")}</div>
      <div className="grid grid-cols-3 gap-2">
        <button type="button" onClick={copy} className="min-h-[52px] rounded-xl bg-holly px-2 text-sm font-semibold text-white">
          {copied ? "Copied ✓" : "Copy link"}
        </button>
        <button
          type="button"
          disabled={!canShare}
          onClick={() => navigator.share?.({ url, text: `Join ${tableName} for secret missions ${THEME.emoji}` }).catch(() => {})}
          className="min-h-[52px] rounded-xl bg-white px-2 text-sm font-semibold ring-1 ring-pine/15 disabled:opacity-40"
        >
          Share…
        </button>
        <button
          type="button"
          onClick={() => setShowQR((v) => !v)}
          className="min-h-[52px] rounded-xl bg-white px-2 text-sm font-semibold ring-1 ring-pine/15"
        >
          {showQR ? "Hide QR" : "QR code"}
        </button>
      </div>
      {showQR ? (
        <div className="fade-up mt-4 flex justify-center rounded-2xl bg-white p-4">
          <QRCodeSVG value={url} size={200} fgColor={THEME.colors.pine} />
        </div>
      ) : null}
    </div>
  );
}
