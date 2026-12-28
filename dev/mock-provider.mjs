// A fake OpenAI-compatible model provider for the disposable test profile.
// It answers every chat completion with a canned text, so sessions can be seeded
// without an account, an API key or any network access. Loopback only.
import { createServer } from "node:http"
import { pathToFileURL } from "node:url"
import { demoReply } from "./demo.mjs"

const LONG = Array.from({ length: 40 }, (_, i) => `Line ${i + 1} of a long reply.`).join("\n\n")

function text(message) {
  const content = message?.content
  if (typeof content === "string") return content
  if (Array.isArray(content)) return content.map((part) => part.text ?? "").join(" ")
  return ""
}

function userTexts(body) {
  return (body.messages ?? []).filter((item) => item.role === "user").map(text)
}

// A compaction asks for a summary that keeps the section headings of a <template>.
// Answer with those headings and nothing under them, so a compaction in a seeded session completes.
function summary(texts) {
  if (!/<template>|summary template/.test(texts.at(-1) ?? "")) return undefined
  const source = [...texts].reverse().find((item) => item.includes("</template>"))
  if (!source) return undefined
  const template = source.slice(source.lastIndexOf("<template>") + "<template>".length, source.lastIndexOf("</template>"))
  const headings = template.split("\n").filter((line) => /^#{1,6} /.test(line))
  return headings.length ? headings.map((heading) => `${heading}\n- (none)`).join("\n\n") : template.trim()
}

function reply(body) {
  const texts = userTexts(body)
  const last = texts.at(-1) ?? ""
  return summary(texts) ?? demoReply(last.trim()) ?? (/\blong\b/i.test(last) ? LONG : "ok")
}

/** "ask me" in the last question: the app's own `question` tool, which waits for an answer over the composer ("ask me 9": with nine options). "ask permission": an `.env` file, which the app asks about. */
function askCall(body) {
  const messages = body.messages ?? []
  const asked = messages.findLastIndex((item) => item.role === "user")
  const last = text(messages[asked])
  if (messages.slice(asked).some((item) => item.role === "tool")) return undefined
  const tool = (name) => (body.tools ?? []).find((each) => each.function?.name === name)?.function
  const call = (name, args) => ({ index: 0, id: "call_mock_ask", type: "function", function: { name, arguments: JSON.stringify(args) } })
  if (/\bask me\b/.test(last) && tool("question")) {
    const options = Number(/\bask me (\d+)/.exec(last)?.[1] ?? 2)
    return call("question", { questions: [{ question: "Which sample?", header: "Sample", options: Array.from({ length: options }, (_, i) => ({ label: `Sample ${i + 1}`, description: "One of the samples to choose from" })) }] })
  }
  if (/\bask permission\b/.test(last) && tool("read")) {
    const path = Object.keys(tool("read").parameters?.properties ?? {}).find((name) => /path/i.test(name)) ?? "path"
    return call("read", { [path]: "sample.env" })
  }
  return undefined
}

/**
 * "two steps" in the last question: the first answer reads a file with the app's own `read` tool,
 * so the reply has two messages. Only when the request offers the tool and it has not run yet.
 */
function toolCall(body) {
  const messages = body.messages ?? []
  const asked = messages.findLastIndex((item) => item.role === "user")
  if (!/\btwo steps\b/.test(text(messages[asked])) || messages.slice(asked).some((item) => item.role === "tool")) return undefined
  const read = (body.tools ?? []).find((tool) => tool.function?.name === "read")?.function
  if (!read) return undefined
  const path = Object.keys(read.parameters?.properties ?? {}).find((name) => /path/i.test(name)) ?? "path"
  return { index: 0, id: "call_mock", type: "function", function: { name: "read", arguments: JSON.stringify({ [path]: "." }) } }
}

function chunk(model, delta, finish) {
  return {
    id: "chatcmpl-mock",
    object: "chat.completion.chunk",
    created: Math.floor(Date.now() / 1000),
    model,
    choices: [{ index: 0, delta, finish_reason: finish }],
  }
}

/**
 * Starts the provider. `delay` (ms) slows every reply down, to test prompts sent while the agent is busy.
 * Opt-in hold, for a check that needs a reply kept open: POST <base>/hold makes every reply wait
 * until POST <base>/release. Nothing waits unless /hold was called.
 */
export function start(port, options = {}) {
  const state = { delay: options.delay ?? 0, hold: false, held: [] }
  const server = createServer(async (request, response) => {
    const chunks = []
    for await (const part of request) chunks.push(part)
    if (request.method === "GET" && request.url?.endsWith("/models")) {
      response.writeHead(200, { "content-type": "application/json" })
      return response.end(JSON.stringify({ object: "list", data: [{ id: "echo", object: "model", owned_by: "mock" }] }))
    }
    if (request.method === "POST" && request.url?.endsWith("/delay")) {
      state.delay = Number(Buffer.concat(chunks).toString() || 0)
      response.writeHead(204)
      return response.end()
    }
    if (request.method === "POST" && (request.url?.endsWith("/hold") || request.url?.endsWith("/release"))) {
      state.hold = request.url.endsWith("/hold")
      if (!state.hold) for (const release of state.held.splice(0)) release()
      response.writeHead(204)
      return response.end()
    }
    if (request.method !== "POST" || !request.url?.endsWith("/chat/completions")) {
      response.writeHead(404, { "content-type": "application/json" })
      return response.end(JSON.stringify({ error: { message: "not found" } }))
    }
    let body = {}
    try {
      body = JSON.parse(Buffer.concat(chunks).toString() || "{}")
    } catch {}
    const model = body.model ?? "echo"
    const text = reply(body)
    const usage = { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 }
    if (state.delay) await new Promise((resolve) => setTimeout(resolve, state.delay))
    if (state.hold) await new Promise((resolve) => state.held.push(resolve))
    if (!body.stream) {
      response.writeHead(200, { "content-type": "application/json" })
      return response.end(
        JSON.stringify({
          id: "chatcmpl-mock",
          object: "chat.completion",
          created: Math.floor(Date.now() / 1000),
          model,
          choices: [{ index: 0, message: { role: "assistant", content: text }, finish_reason: "stop" }],
          usage,
        }),
      )
    }
    response.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache" })
    const call = toolCall(body) ?? askCall(body)
    response.write(`data: ${JSON.stringify(chunk(model, { role: "assistant", content: call ? "First step." : text, ...(call ? { tool_calls: [call] } : {}) }, null))}\n\n`)
    response.write(`data: ${JSON.stringify({ ...chunk(model, {}, call ? "tool_calls" : "stop"), usage })}\n\n`)
    response.end("data: [DONE]\n\n")
  })
  return new Promise((resolve, reject) => {
    server.once("error", reject)
    server.listen(port, "127.0.0.1", () => resolve(server))
  })
}

/** Starts the provider unless something already listens on the port. Returns a stop function. */
export async function ensure(port, options) {
  try {
    const server = await start(port, options)
    return () => new Promise((resolve) => server.close(resolve))
  } catch (error) {
    if (error.code === "EADDRINUSE") return async () => {}
    throw error
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const port = Number(process.argv[2] ?? process.env.WAYPOINTS_MOCK_PORT)
  if (!port) {
    console.error("Usage: node dev/mock-provider.mjs <port>")
    process.exit(1)
  }
  await start(port)
  console.error(`Mock provider on http://127.0.0.1:${port}/v1`)
}
