import { DEFAULT_LANG, formatError, getDict, type ErrorCode, type ErrorParams } from "@/i18n";

/**
 * An error the API reports to the user. The response carries `code` (and `params`) so the client
 * can show it in the viewer's language; `error` holds the English text as a fallback.
 */
export class RoomError extends Error {
  constructor(
    public status: number,
    public code: ErrorCode,
    public params: ErrorParams = {},
  ) {
    super(formatError(getDict(DEFAULT_LANG), code, params));
  }
}
