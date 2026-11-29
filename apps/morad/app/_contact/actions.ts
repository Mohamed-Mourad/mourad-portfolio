"use server";

import { headers } from "next/headers";
import type { ContactState } from "./schema";
import { clientIp, submitContact } from "./submit";

/** The contact form's server action: works without JavaScript (the form posts, the page answers). */
export async function sendContact(_prev: ContactState, fd: FormData): Promise<ContactState> {
  return submitContact(fd, clientIp(await headers()));
}
