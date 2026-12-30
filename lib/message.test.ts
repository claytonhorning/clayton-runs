import assert from "node:assert/strict";
import { test } from "node:test";
import worker, { type Env } from "../worker.ts";

const SITE = "https://claytonhorning.com";
const good = { name: "Ada", email: "ada@example.com", message: "Run Saturday?\nLakefront" };

/** Sends the form, and tells what came back and what was emailed. */
async function send(form: unknown, { origin = SITE, success = true, fails = false } = {}) {
  const sent: Parameters<Env["EMAIL"]["send"]>[0][] = [];
  const env: Env = {
    EMAIL: { send: async (mail) => { if (fails) throw new Error("down"); sent.push(mail); } },
    LIMIT: { limit: async () => ({ success }) },
  };
  const { status } = await worker.fetch(new Request(`${SITE}/message`, { method: "POST", headers: { origin }, body: JSON.stringify(form) }), env);
  return { status, sent };
}

test("a message is emailed, and replying goes to its writer", async () => {
  const { status, sent: [mail] } = await send(good);
  assert.equal(status, 204);
  assert.equal(mail.replyTo, "ada@example.com");
  assert.equal(mail.text, "Run Saturday?\nLakefront\n\nAda\nada@example.com");
});

test("a name can't add lines to the subject", async () => {
  assert.equal((await send({ ...good, name: "Ada\r\nBcc: x@example.com" })).sent[0].subject, "Message from Ada Bcc: x@example.com");
});

test("nothing is emailed when something is missing, wrong, too much or from elsewhere", async () => {
  for (const change of [{ name: " " }, { email: "ada" }, { email: "a@b.co, c@d.co" }, { message: "" }]) {
    assert.deepEqual(await send({ ...good, ...change }), { status: 400, sent: [] });
  }
  assert.deepEqual(await send(null), { status: 400, sent: [] });
  assert.deepEqual(await send(good, { origin: "https://example.com" }), { status: 403, sent: [] });
  assert.deepEqual(await send(good, { success: false }), { status: 429, sent: [] });
  assert.deepEqual(await send({ ...good, website: "spam" }), { status: 204, sent: [] });
});

test("the page hears about it when the email fails", async () => {
  console.error = () => {};
  assert.equal((await send(good, { fails: true })).status, 502);
});
