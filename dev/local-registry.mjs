// A throwaway npm registry on loopback that serves one packed archive, to try
// `opencode plugin add <name>` before anything is published.
//
// Usage:  node dev/local-registry.mjs <archive.tgz>     # prints the registry URL, serves until stopped
import { execFileSync } from "node:child_process"
import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import { createServer } from "node:http"
import { basename } from "node:path"
import { pathToFileURL } from "node:url"

/** Serves the archive as the only version of its package. Every other request is a 404. */
export function serve(archive) {
  const bytes = readFileSync(archive)
  const manifest = JSON.parse(execFileSync("tar", ["-xzOf", archive, "package/package.json"], { encoding: "utf8" }))
  const file = basename(archive)
  const requests = []
  const server = createServer((request, response) => {
    const path = decodeURIComponent(new URL(request.url, "http://localhost").pathname)
    requests.push(`${request.method} ${path}`)
    const base = `http://${request.headers.host}`
    if (request.method === "GET" && path === `/${manifest.name}`) {
      const version = {
        ...manifest,
        dist: {
          tarball: `${base}/${manifest.name}/-/${file}`,
          shasum: createHash("sha1").update(bytes).digest("hex"),
          integrity: `sha512-${createHash("sha512").update(bytes).digest("base64")}`,
        },
      }
      response.writeHead(200, { "content-type": "application/json" })
      return response.end(JSON.stringify({ name: manifest.name, "dist-tags": { latest: manifest.version }, versions: { [manifest.version]: version }, time: { [manifest.version]: new Date().toISOString() } }))
    }
    if (request.method === "GET" && path === `/${manifest.name}/-/${file}`) {
      response.writeHead(200, { "content-type": "application/octet-stream", "content-length": bytes.length })
      return response.end(bytes)
    }
    response.writeHead(404, { "content-type": "application/json" })
    response.end(JSON.stringify({ error: "not found" }))
  })
  return new Promise((resolve, reject) => {
    server.once("error", reject)
    server.listen(0, "127.0.0.1", () => resolve({ url: `http://127.0.0.1:${server.address().port}/`, name: manifest.name, version: manifest.version, requests, close: () => new Promise((done) => server.close(done)) }))
  })
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const registry = await serve(process.argv[2])
  console.log(registry.url)
}
