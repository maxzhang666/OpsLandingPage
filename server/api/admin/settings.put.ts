import { z } from "zod";
import { setSettings } from "../../utils/settings";
import { SETTINGS_KEYS } from "../../utils/settings-keys";
import { requireAdmin } from "./_shared/require-admin";

const Body = z.object(
  Object.fromEntries(SETTINGS_KEYS.map((k) => [k, z.string().max(2000).optional()])) as Record<string, z.ZodOptional<z.ZodString>>
);

export default defineEventHandler(async (event) => {
  requireAdmin(event);
  const body = await readBody(event);
  const parsed = Body.safeParse(body ?? {});
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: parsed.error.issues[0]?.message || "Invalid body" });
  }
  const patch: Record<string, string> = {};
  for (const [k, v] of Object.entries(parsed.data)) {
    if (typeof v === "string") patch[k] = v;
  }
  await setSettings(patch as never);
  return { ok: true };
});
