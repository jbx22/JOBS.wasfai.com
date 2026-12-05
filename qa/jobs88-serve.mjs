import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
const extensions = { ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript", ".html": "text/html", ".png": "image/png", ".webmanifest": "application/manifest+json" };
createServer(async (req, res) => {
  const path = new URL(req.url, "http://127.0.0.1").pathname;
  if (path.startsWith("/api/")) return res.writeHead(404).end();
  const ext = path.includes(".") ? path.slice(path.lastIndexOf(".")) : ".html";
  try {
    const file = ext === ".html" ? "/index.html" : path;
    const body = await readFile(new URL("../public" + file, import.meta.url));
    res.writeHead(200, { "Content-Type": (extensions[ext] || "application/octet-stream") + (ext === ".html" ? "; charset=utf-8" : "") }).end(body);
  } catch { res.writeHead(404).end(); }
}).listen(8787, "127.0.0.1");
