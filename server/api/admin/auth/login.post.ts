import { z } from "zod";
import { checkPassword, setAdminSession } from "../../../utils/auth";

const Body = z.object({ password: z.string().min(1) });

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const parsed = Body.safeParse(body);
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: "Invalid body" });
  }
  if (!checkPassword(parsed.data.password)) {
    throw createError({ statusCode: 401, statusMessage: "Invalid password" });
  }
  setAdminSession(event);
  return { ok: true };
});
