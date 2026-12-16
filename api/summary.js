module.exports = async (req, res) => {
  const { SUPABASE_URL: url, SUPABASE_KEY: key, ANTHROPIC_API_KEY: ai } = process.env;
  if (req.method !== "POST") return res.status(405).end();
  const headers = { apikey: key, Authorization: req.headers.authorization || "" };
  const r = await fetch(url + "/rest/v1/profiles?select=role", { headers });
  const rows = r.ok ? await r.json() : [];
  if (rows[0]?.role !== "doctor") return res.status(403).json({ error: "Doctors only" });
  const out = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": ai, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model: "claude-haiku-5-5", max_tokens: 1000,
      system: "Rewrite the clinical notes as a short plain-language action plan for the patient. Add nothing that is not in the notes.",
      messages: [{ role: "user", content: String(req.body?.notes || "").slice(0, 4000) }]
    })
  });
  const data = await out.json();
  if (!out.ok) return res.status(502).json({ error: "AI request failed" });
  res.json({ summary: data.content.filter(c => c.type === "text").map(c => c.text).join("") });
};
