const http = require('http');

const TEST_CASES = [
  { name: 'Anticoagulant Polypharmacy', drugs: ['warfarin', 'aspirin', 'amiodarone'], condition: 'atrial fibrillation' },
  { name: 'Cardio-Renal Triple Whammy', drugs: ['metformin', 'lisinopril', 'ibuprofen'], condition: 'type 2 diabetes' },
  { name: 'Immuno-Oncology Check', drugs: ['pembrolizumab', 'prednisone'], condition: 'lung cancer' },
  { name: 'Single-Agent Control (Cetirizine)', drugs: ['cetirizine'], condition: 'allergic rhinitis' }
];

function postAnalyze(payload) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(payload);
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: process.env.PORT || 3036,
        path: '/api/analyze',
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) }
      },
      res => {
        let body = '';
        res.on('data', c => { body += c; });
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, json: JSON.parse(body) });
          } catch (e) {
            reject(e);
          }
        });
      }
    );
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

async function main() {
  const results = [];
  for (const tc of TEST_CASES) {
    const t0 = Date.now();
    const res = await postAnalyze({ drugs: tc.drugs, condition: tc.condition });
    const wallMs = Date.now() - t0;
    const j = res.json;
    results.push({
      case: tc.name,
      status: res.status,
      mode: j.mode,
      wallMs,
      serverLatencyMs: j.totalLatencyMs,
      riskScore: j.synthesis?.riskScore,
      riskTier: j.synthesis?.riskTier,
      labelMatches: j.synthesis?.labelCrossMatches?.length || 0,
      sharedReactions: j.synthesis?.sharedReactions?.length || 0,
      trialsFound: j.trials?.studies?.length || 0,
      pubmedFound: j.pubmed?.articles?.length || 0
    });
  }
  console.log(JSON.stringify(results, null, 2));
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
