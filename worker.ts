// Emails what is written in the message box. Every other address is a file in `out`, which Cloudflare serves before this runs.
import { EMAIL } from "./lib/links.ts";

type Mail = { to: string; from: { email: string; name: string }; replyTo: string; subject: string; text: string };
export type Env = {
  EMAIL: { send(mail: Mail): Promise<unknown> };
  LIMIT: { limit(options: { key: string }): Promise<{ success: boolean }> };
};

const FROM = "hello@claytonhorning.com";
const answer = (status: number) => new Response(null, { status });
const line = (value: unknown, most: number) => (typeof value === "string" ? value.replace(/[\p{Cc}\s]+/gu, " ").trim().slice(0, most) : "");

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname, origin } = new URL(request.url);
    if (pathname !== "/message") return new Response("Not found", { status: 404 });
    if (request.method !== "POST") return answer(405);
    if (request.headers.get("origin") !== origin) return answer(403); // only from the site itself
    const { success } = await env.LIMIT.limit({ key: request.headers.get("cf-connecting-ip") ?? "" });
    if (!success) return answer(429);

    const body = await request.text();
    if (body.length > 10_000) return answer(413);
    let form: Record<string, unknown>;
    try {
      form = Object(JSON.parse(body));
    } catch {
      return answer(400);
    }
    if (form.website) return answer(204); // people can't see this field, so a bot filled it in
    const name = line(form.name, 80), email = line(form.email, 254), message = typeof form.message === "string" ? form.message.trim().slice(0, 1500) : "";
    if (!name || !message || !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(email)) return answer(400);
    try {
      await env.EMAIL.send({
        to: EMAIL, from: { email: FROM, name: "claytonhorning.com" }, replyTo: email,
        subject: `Message from ${name}`, text: `${message}\n\n${name}\n${email}`,
      });
    } catch (error) {
      console.error("The message was not sent:", (error as { code?: string }).code ?? error);
      return answer(502);
    }
    return answer(204);
  },
};
