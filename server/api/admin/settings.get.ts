import { getSettings } from "../../utils/settings";
import { requireAdmin } from "./_shared/require-admin";

export default defineEventHandler(async (event) => {
  requireAdmin(event);
  return getSettings();
});
