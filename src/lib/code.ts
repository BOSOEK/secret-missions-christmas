import { customAlphabet } from "nanoid";

export const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const generateCode = customAlphabet(CODE_ALPHABET, 5);
const CODE_RE = new RegExp(`^[${CODE_ALPHABET}]{5}$`);

export function normalizeCode(raw: string): string | null {
  const code = raw.trim().toUpperCase();
  return CODE_RE.test(code) ? code : null;
}
