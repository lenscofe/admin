// Zero-dependency production server for the built SPA in ./dist.
// Used where the host runs `npm start` (AletCloud buildpacks); the Docker image uses Caddy
// with the same behaviour.
//   - listens on $PORT (default 8080) on every interface
//   - /assets/* is hashed build output: cached for a year, and a missing file is a real 404
//   - every other path serves the file if it exists, otherwise index.html (client routing),
//     revalidated on each load so a deploy is picked up right away
//   - security headers on every response; gzip for text when the client accepts it
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const ROOT = fileURLToPath(new URL("./dist/", import.meta.url));
const PORT = Number(process.env.PORT) || 8080;

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".txt": "text/plain; charset=utf-8",
};
const COMPRESSIBLE = /^(text\/|application\/(json|manifest\+json)|image\/svg)/;

// In-memory cache: the build output never changes while the process runs.
const cache = new Map();
async function load(path) {
  if (cache.has(path)) return cache.get(path);
  let entry = null;
  try {
    if ((await stat(path)).isFile()) {
      const body = await readFile(path);
      const type = TYPES[extname(path).toLowerCase()] ?? "application/octet-stream";
      const gz = COMPRESSIBLE.test(type) && body.length > 1024 ? gzipSync(body) : null;
      entry = { body, gz, type };
    }
  } catch {
    entry = null;
  }
  cache.set(path, entry);
  return entry;
}

function resolveSafe(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  const full = normalize(join(ROOT, decoded));
  return full.startsWith(ROOT) || full + sep === ROOT ? full : null;
}

export function startServer(headers) {
  const server = createServer(async (req, res) => {
    for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, { Allow: "GET, HEAD" }).end();
      return;
    }
    const path = new URL(req.url ?? "/", "http://x").pathname;

    if (path === "/healthz") {
      res.writeHead(200, { "Content-Type": "text/plain", "Cache-Control": "no-store" }).end("ok");
      return;
    }

    const isAsset = path.startsWith("/assets/");
    const target = resolveSafe(path);
    let file = target && !path.endsWith("/") ? await load(target) : null;
    if (!file && isAsset) {
      res.writeHead(404, { "Content-Type": "text/plain", "Cache-Control": "no-store" }).end("Not found");
      return;
    }
    if (!file) file = await load(join(ROOT, "index.html"));
    if (!file) {
      res.writeHead(500, { "Content-Type": "text/plain" }).end("Build output missing: run npm run build");
      return;
    }

    const useGz = file.gz && /\bgzip\b/.test(req.headers["accept-encoding"] ?? "");
    const body = useGz ? file.gz : file.body;
    res.writeHead(200, {
      "Content-Type": file.type,
      "Content-Length": body.length,
      "Cache-Control": isAsset ? "public, max-age=31536000, immutable" : "no-cache",
      Vary: "Accept-Encoding",
      ...(useGz ? { "Content-Encoding": "gzip" } : {}),
    });
    res.end(req.method === "HEAD" ? undefined : body);
  });

  server.listen(PORT, "0.0.0.0", () => console.log(`Serving ${ROOT} on :${PORT}`));
  const stop = () => server.close(() => process.exit(0));
  process.on("SIGTERM", stop);
  process.on("SIGINT", stop);
}

// ── LENS Admin headers (same as the Caddyfile) ────────────────────────────────
// API_ORIGIN defaults to the API this bundle was built against; STORAGE_ORIGIN is
// the object storage host(s) for uploads and images, space-separated.
const API_ORIGIN = process.env.API_ORIGIN || process.env.VITE_API_URL || "";
const STORAGE_ORIGIN = process.env.STORAGE_ORIGIN || "https://s3.aletcloud.com";
// The website, shown in the section editor's live preview.
const WEB_ORIGIN = process.env.WEB_ORIGIN || process.env.VITE_WEB_URL || "https://lenscofe.com";

startServer({
  "Content-Security-Policy": [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${STORAGE_ORIGIN}`,
    "font-src 'self'",
    `connect-src 'self' ${API_ORIGIN} ${STORAGE_ORIGIN}`,
    `frame-src ${WEB_ORIGIN}`,
    "form-action 'self'",
    "frame-ancestors 'none'",
    "base-uri 'none'",
    "object-src 'none'",
  ].join("; "),
  "Strict-Transport-Security": "max-age=31536000",
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
  "Cross-Origin-Opener-Policy": "same-origin",
  "X-Robots-Tag": "noindex, nofollow",
});
