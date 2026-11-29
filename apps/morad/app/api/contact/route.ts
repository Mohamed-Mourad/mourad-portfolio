import { NextResponse } from "next/server";
import { clientIp, submitContact } from "../../_contact/submit";

/**
 * The contact form's route-handler fallback (13-contact.md): the same submit path as the server
 * action, for clients that post the form directly. Answers JSON: the state the form would show.
 */
export async function POST(req: Request) {
  let fd: FormData;
  try {
    fd = await req.formData();
  } catch {
    return NextResponse.json({ status: "error" }, { status: 400 });
  }
  const state = await submitContact(fd, clientIp(req.headers));
  const code = state.status === "invalid" ? 422 : state.status === "error" ? (state.limited ? 429 : 502) : 200;
  return NextResponse.json(state, { status: code });
}
