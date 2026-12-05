import test from "node:test";
test("read the live public job source links", async () => {
  const origin = "https://jobs.wasfai.com";
  const get = path => fetch(origin + path, { signal: AbortSignal.timeout(12000), headers: { "Cache-Control": "no-cache" } });
  const version = await get("/api/version");
  const sourceResponse = await get("/api/sources");
  const sources = (await sourceResponse.json()).sources || [];
  console.log("LIVE-JOBS version", version.status, await version.text(), "sources", sourceResponse.status);
  const targets = ["saudi-zatca", "saudi-expro", "saudi-sama", "saudi-misa", "tamara-greenhouse", "ksa-aecom2-smartrecruiters"];
  const summary = await Promise.all(targets.map(async id => {
    const source = sources.find(s => s.id === id);
    const routes = [
      "/jobs?view=browse&source_id=" + id,
      "/api/jobs/search?source_id=" + id + "&limit=2&offset=0",
      "/vacancies?source_id=" + id,
    ];
    try {
      const [app, api, catalogue] = await Promise.all(routes.map(get));
      const payload = await api.json().catch(() => ({}));
      const appText = await app.text();
      const catalogueText = await catalogue.text();
      const sample = payload.jobs?.[0];
      const detail = sample ? await get(sample.public_url || "/vacancies/" + sample.public_id) : null;
      return { id, sourceCount: source?.job_count, portal: source?.url, app: app.status, appShell: appText.includes('id="app"'), api: api.status, total: payload.total, code: payload.code, catalogue: catalogue.status, catalogueHasSample: Boolean(sample && catalogueText.includes(sample.title)), sample: sample && { id: sample.public_id, title: sample.title, detail: detail?.status, sourceUrl: sample.source_url } };
    } catch (error) { return { id, error: error.message }; }
  }));
  for (const row of summary) console.log("LIVE-JOBS source", JSON.stringify(row));
});
