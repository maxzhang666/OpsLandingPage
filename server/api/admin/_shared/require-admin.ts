import type { H3Event } from "h3";
import { isAdminAuthed } from "../../../utils/auth";

export function requireAdmin(event: H3Event) {
  if (!isAdminAuthed(event)) {
    throw createError({ statusCode: 401, statusMessage: "Unauthorized" });
  }
}
