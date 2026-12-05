import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { buildDocx } from "../public/resume-docx.mjs";

const original = [
  "الاسم الكامل: ريم ناصر يوسف", "المسمى الوظيفي: مهندسة صيانة", "المدينة: الرياض",
  "المهارات الفنية: إدارة المخاطر، الصيانة الوقائية", "اللغات: العربية، الإنجليزية",
  "الخبرة العملية", "أشرفت على الصيانة الوقائية لمعدات المصنع من ٢٠١٩ إلى ٢٠٢٣.",
  "أبرز الإنجازات: خفضت مدة التوقف بمقدار ١٥٪.", "المؤهلات العلمية: بكالوريوس الهندسة الميكانيكية",
].join("\n");
const master = original.replace("الاسم الكامل: ", "") + "\nأشرفت على أعمال تخطيط الصيانة الوقائية.";
const word = Buffer.from(buildDocx(original, "ar"));
const supported = { ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css" };
let saved = {};
let coached = false;
const server = createServer(async (req, res) => {
  const { pathname } = new URL(req.url, "http://localhost");
  if (pathname.startsWith("/api/")) {
    let json = {};
    switch (pathname) {
      case "/api/auth/session": json = { authenticated: true, user: { sub: "qa-ar", name: "QA" } }; break;
      case "/api/ai-health": json = { ready: true, provider: "deepseek" }; break;
      case "/api/bootstrap": json = { profile: {}, jobs: [], sources: [] }; break;
      case "/api/sources": json = { sources: [] }; break;
      case "/api/me/state":
        if (req.method === "PUT") {
          const chunks = [];
          for await (const chunk of req) chunks.push(chunk);
          saved = JSON.parse(Buffer.concat(chunks)).state;
        }
        json = { authenticated: true, state: saved, storage: "postgres-normalized" };
        break;
      case "/api/resumes": json = { file: req.method === "POST" ? { id: "qa", name: "سيرة.docx" } : null }; break;
      case "/api/resume-coach":
        const chunks = [];
        for await (const chunk of req) chunks.push(chunk);
        const input = JSON.parse(Buffer.concat(chunks));
        coached = input.locale === "ar" && input.profile.resume_text === original;
        json = { provider: "deepseek", ar_master_resume: master, en_master_resume: "", search_profile: {} };
        break;
    }
    res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(json));
    return;
  }
  if (pathname === "/sw.js") return res.writeHead(404).end();
  try {
    const file = pathname === "/account" || pathname === "/" ? "/index.html" : pathname;
    const ext = file.slice(file.lastIndexOf("."));
    const body = await readFile(new URL("../public" + file, import.meta.url));
    res.writeHead(200, { "Content-Type": supported[ext] || "text/html; charset=utf-8" }).end(body);
  } catch { res.writeHead(404).end(); }
});
await new Promise((resolve, reject) => {
  server.on("error", reject);
  server.listen(0, "127.0.0.1", resolve);
});
const origin = "http://127.0.0.1:" + server.address().port;
const browserProfile = join(tmpdir(), "jobs85-headless-browser-" + process.pid);
const chrome = spawn("google-chrome", [
  "--headless", "--no-sandbox", "--disable-gpu", "--disable-background-networking", "--no-first-run", "--remote-debugging-port=0", "--remote-allow-origins=http://127.0.0.1",
  "--user-data-dir=" + browserProfile, "about:blank",
], { stdio: ["ignore", "ignore", "pipe"], windowsHide: true });
const pending = new Map();
let id = 0, stderr = "", socket;
chrome.stderr.on("data", chunk => { stderr += chunk.toString(); });
function call(method, params = {}, sessionId) {
  const requestId = ++id;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Chrome timed out: " + method + "\n" + stderr.slice(-1000))), 8000);
    pending.set(requestId, message => {
      clearTimeout(timer);
      pending.delete(requestId);
      if (message.error) reject(new Error(JSON.stringify(message.error)));
      else resolve(message.result);
    });
    socket.send(JSON.stringify({ id: requestId, method, params, sessionId }));
  });
}
try {
  let debuggerEndpoint;
  for (let attempt = 0; attempt < 50; attempt++) {
    debuggerEndpoint = stderr.match(/DevTools listening on (ws:\/\/127\.0\.0\.1:\d+\/\S+)/)?.[1];
    if (debuggerEndpoint) break;
    await sleep(120);
  }
  assert.ok(debuggerEndpoint, stderr.slice(-1000));
  const debugUrl = new URL(debuggerEndpoint);
  const connectivity = await fetch("http://" + debugUrl.host + "/json/version", { signal: AbortSignal.timeout(5000) });
  console.log("Local browser debug response status", connectivity.status);
  assert.equal(connectivity.status, 200);
  socket = new WebSocket(debuggerEndpoint, { headers: { Origin: "http://127.0.0.1" } });
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", event => reject(Error("Browser connection failed: " + (event.error || "") + "\n" + stderr.slice(-1500))), { once: true });
  });
  socket.addEventListener("message", ({ data }) => {
    const message = JSON.parse(data);
    pending.get(message.id)?.(message);
  });
  const { targetId } = await call("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await call("Target.attachToTarget", { targetId, flatten: true });
  const tab = (method, params) => call(method, params, sessionId);
  const evaluate = async (expression) => {
    const r = await tab("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  async function until(expression, label) {
    for (let attempt = 0; attempt < 60; attempt++) {
      const result = await evaluate(expression).catch(() => null);
      if (result) return result;
      await sleep(150);
    }
    throw Error(label + " did not succeed\n" + await evaluate("document.body.innerText.slice(0, 1000)"));
  }
  await tab("Page.navigate", { url: origin + "/account?lang=en" });
  await until("document.documentElement.lang === 'en' && !!document.querySelector('[data-resume-kind=pdf]')", "English URL");
  await tab("Page.navigate", { url: origin + "/account" });
  await until("document.documentElement.lang === 'ar' && document.documentElement.dir === 'rtl' && !!document.querySelector('[data-resume-kind=pdf]')", "Arabic default");
  console.log("Arabic default and RTL verified in Chromium");
  const put = (encoded, filename, mime) => evaluate("(() => { const u = document.querySelector('[data-resume-kind=pdf]'); const data = new DataTransfer(); data.items.add(new File([Uint8Array.from(atob(" + JSON.stringify(encoded) + "), x => x.charCodeAt(0))], " + JSON.stringify(filename) + ", {type:" + JSON.stringify(mime) + "})); u.files = data.files; u.dispatchEvent(new Event('change', {bubbles:true})); })()");
  await put(word.toString("base64"), "سيرة.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
  await until("document.querySelector('[data-original-resume]')?.value === " + JSON.stringify(original), "Arabic Word extraction");
  for (const [key, expected] of Object.entries({ display_name: "ريم ناصر يوسف", target_roles: "مهندسة صيانة", target_locations: "الرياض", resume_skills: "إدارة المخاطر، الصيانة الوقائية", resume_languages: "العربية، الإنجليزية", resume_work_examples: "خفضت مدة التوقف بمقدار ١٥٪." })) {
    assert.equal(await evaluate("document.querySelector('[data-profile-field=" + key + "]')?.value"), expected);
  }
  console.log("Arabic Word upload and all six profile fields verified in Chromium");
  await evaluate("document.querySelector('[data-resume-coach]').click()");
  await until("document.querySelector('[data-master-resume=ar]')?.value === " + JSON.stringify(master), "Arabic coach output");
  assert.equal(coached, true);
  await evaluate("document.querySelector('[data-approve-master-resume]').click()");
  await until("document.querySelector('[data-export-master=ar]')?.disabled === false", "Approval");
  for (let attempt = 0; attempt < 30 && saved.masterResume?.ar !== master; attempt++) await sleep(100);
  assert.equal(saved.masterResume?.ar, master);
  console.log("Arabic coach response, approval, download enablement and persistence verified using a mocked provider");
  await evaluate("document.body.replaceChildren(Object.assign(document.createElement('pre'), {textContent:" + JSON.stringify(original) + "})); document.body.dir='rtl'; document.querySelector('pre').style='font:16pt Arial; text-align:right'");
  await evaluate("document.fonts.ready.then(() => true)");
  const { data: pdf } = await tab("Page.printToPDF");
  const extracted = await evaluate("(async () => { const {extractResumeFileText} = await import('/resume-extraction.js'); return extractResumeFileText(new File([Uint8Array.from(atob(" + JSON.stringify(pdf) + "), c => c.charCodeAt(0))], 'سيرة.pdf')); })()");
  assert.match(extracted, /ريم ناصر يوسف/);
  assert.match(extracted, /مهندسة صيانة/);
  console.log("Arabic native PDF extraction verified in Chromium");
} finally {
  socket?.close();
  chrome.kill();
  server.closeAllConnections();
  server.close();
}

