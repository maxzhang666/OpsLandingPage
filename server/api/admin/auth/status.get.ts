import { isAdminAuthed } from "../../../utils/auth";

export default defineEventHandler((event) => {
  return { authed: isAdminAuthed(event) };
});
