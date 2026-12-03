// Structured logs: one JSON line per event, visible in Vercel → Logs.
// Never log card data or secrets; Flitt sends only masked card numbers anyway.
export function log(event, data = {}) {
  const safe = { ...data };
  delete safe.signature;
  delete safe.secret;
  console.log(JSON.stringify({ t: new Date().toISOString(), event, ...safe }));
}
