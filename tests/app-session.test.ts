import { expect, test } from "vitest"
import { sessionFacts } from "../src/app/session"
import { SessionGone, type Request } from "../src/source/messages"
import { gone, rootSession } from "./fixtures/api"

const SESSION = "ses_sampleA000000000000000"
const DETAILS = `/api/session/${SESSION}`
const ok = (data: unknown) => ({ ok: true, status: 200, json: { data } })
const outcome = (promise: Promise<unknown>) => promise.then((value) => ({ value }), (error: unknown) => ({ error }))

test("only the details' not-found answer says the session is gone", async () => {
  const request: Request = async (path) => (path === DETAILS ? gone(path, SESSION) : ok([]))
  await expect(sessionFacts(request)(SESSION)).rejects.toBeInstanceOf(SessionGone)
})

test("a 404 of the inbox, or another 404 of the details, is a failure, not gone", async () => {
  const inbox404: Request = async (path) => (path === DETAILS ? ok(rootSession(SESSION)) : gone(path, SESSION))
  const route404: Request = async (path) => (path === DETAILS ? { ok: false, status: 0, error: `GET ${path}: Not Found: http status: 404` } : ok([]))
  const otherSession: Request = async (path) => (path === DETAILS ? gone(path, "ses_other00000000000000000") : ok([]))
  const bare404: Request = async (path) => (path === DETAILS ? { ok: false, status: 404 } : ok([]))
  for (const request of [inbox404, route404, otherSession, bare404]) {
    const result = await outcome(sessionFacts(request)(SESSION))
    expect("error" in result ? result.error : undefined).not.toBeInstanceOf(SessionGone)
    expect("value" in result ? result.value : undefined).toBeUndefined()
  }
})
