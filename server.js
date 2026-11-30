const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const PORT = process.env.PORT || 3036;
const PUBLIC_DIR = path.join(__dirname, 'public');

// Drug class / keyword synonyms for transparent FDA label interaction cross-checking
const DRUG_SYNONYMS = {
  warfarin: ['warfarin', 'coumadin', 'anticoagulant', 'vitamin k antagonist', 'inr'],
  aspirin: ['aspirin', 'salicylate', 'nsaid', 'antiplatelet', 'acetylsalicylic'],
  ibuprofen: ['ibuprofen', 'nsaid', 'nonsteroidal anti-inflammatory', 'cox-2'],
  naproxen: ['naproxen', 'nsaid', 'nonsteroidal anti-inflammatory'],
  amiodarone: ['amiodarone', 'cyp2c9', 'cyp3a4', 'antiarrhythmic', 'p-glycoprotein'],
  clopidogrel: ['clopidogrel', 'antiplatelet', 'cyp2c19', 'plavix'],
  metformin: ['metformin', 'biguanide', 'lactic acidosis', 'renal'],
  lisinopril: ['lisinopril', 'ace inhibitor', 'angiotensin', 'renin-angiotensin'],
  atorvastatin: ['atorvastatin', 'statin', 'hmg-coa', 'cyp3a4'],
  simvastatin: ['simvastatin', 'statin', 'hmg-coa', 'cyp3a4'],
  fluoxetine: ['fluoxetine', 'ssri', 'serotonergic', 'cyp2d6'],
  tramadol: ['tramadol', 'opioid', 'serotonergic', 'cns depressant'],
  prednisone: ['prednisone', 'corticosteroid', 'steroid', 'immunosuppressant'],
  pembrolizumab: ['pembrolizumab', 'pd-1', 'checkpoint inhibitor', 'corticosteroid'],
  omeprazole: ['omeprazole', 'proton pump inhibitor', 'ppi', 'cyp2c19']
};

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png'
};

async function fetchJson(url, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const start = Date.now();
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'PharmacoGuard-2036/1.0 (BUILD-2036-Prototype)' }
    });
    const latencyMs = Date.now() - start;
    if (!res.ok) {
      return { ok: false, status: res.status, latencyMs, data: null };
    }
    const data = await res.json();
    return { ok: true, status: res.status, latencyMs, data };
  } catch (err) {
    return { ok: false, status: 0, latencyMs: Date.now() - start, error: err.message, data: null };
  } finally {
    clearTimeout(timer);
  }
}

function cleanSnippet(arr, maxLen = 420) {
  if (!Array.isArray(arr) || !arr.length) return '';
  const text = String(arr[0]).replace(/\s+/g, ' ').trim();
  return text.length > maxLen ? text.slice(0, maxLen) + '...' : text;
}

async function inspectDrugOpenFDA(drugName) {
  const q = encodeURIComponent(drugName);
  const reactionUrl = `https://api.fda.gov/drug/event.json?search=patient.drug.medicinalproduct:"${q}"&count=patient.reaction.reactionmeddrapt.exact&limit=15`;
  const totalUrl = `https://api.fda.gov/drug/event.json?search=patient.drug.medicinalproduct:"${q}"&limit=1`;
  const seriousUrl = `https://api.fda.gov/drug/event.json?search=patient.drug.medicinalproduct:"${q}"+AND+serious:1&limit=1`;
  const labelUrl = `https://api.fda.gov/drug/label.json?search=openfda.generic_name:"${q}"+OR+openfda.brand_name:"${q}"&limit=1`;

  const [rxRes, totRes, serRes, lblRes] = await Promise.all([
    fetchJson(reactionUrl),
    fetchJson(totalUrl),
    fetchJson(seriousUrl),
    fetchJson(labelUrl)
  ]);

  const reactions = rxRes.ok && rxRes.data?.results
    ? rxRes.data.results.map(r => ({ term: r.term, count: r.count }))
    : [];

  const totalEvents = totRes.ok ? (totRes.data?.meta?.results?.total || 0) : 0;
  const seriousEvents = serRes.ok ? (serRes.data?.meta?.results?.total || 0) : 0;
  const seriousRatio = totalEvents > 0 ? Math.round((seriousEvents / totalEvents) * 1000) / 10 : 0;

  let label = null;
  if (lblRes.ok && lblRes.data?.results?.length) {
    const r = lblRes.data.results[0];
    label = {
      brandName: r.openfda?.brand_name?.[0] || drugName.toUpperCase(),
      genericName: r.openfda?.generic_name?.[0] || drugName.toLowerCase(),
      pharmClass: r.openfda?.pharm_class_epc?.[0] || 'Unclassified',
      boxedWarning: cleanSnippet(r.boxed_warning, 500),
      drugInteractions: cleanSnippet(r.drug_interactions, 900),
      contraindications: cleanSnippet(r.contraindications, 500),
      warnings: cleanSnippet(r.warnings_and_cautions || r.warnings, 500),
      indications: cleanSnippet(r.indications_and_usage, 360),
      rawInteractionText: [
        ...(r.boxed_warning || []),
        ...(r.drug_interactions || []),
        ...(r.contraindications || []),
        ...(r.warnings_and_cautions || r.warnings || [])
      ].join(' ').toLowerCase(),
      sourceUrl: `https://api.fda.gov/drug/label.json?search=openfda.generic_name:"${q}"`
    };
  }

  const liveSuccess = rxRes.ok || totRes.ok || lblRes.ok;

  return {
    drug: drugName,
    liveSuccess,
    latencies: {
      faersReactionsMs: rxRes.latencyMs,
      faersTotalMs: totRes.latencyMs,
      fdaLabelMs: lblRes.latencyMs
    },
    totalEvents,
    seriousEvents,
    seriousRatio,
    topReactions: reactions,
    label
  };
}

async function fetchClinicalTrials(drugs, condition) {
  const buildUrl = (cond, intr) => {
    const params = new URLSearchParams({
      'filter.overallStatus': 'RECRUITING',
      pageSize: '6',
      fields: 'NCTId,BriefTitle,Phase,OverallStatus,Condition,LeadSponsorName'
    });
    if (cond) params.set('query.cond', cond);
    if (intr) params.set('query.intr', intr);
    return `https://clinicaltrials.gov/api/v2/studies?${params.toString()}`;
  };

  let res = await fetchJson(buildUrl(condition, drugs.join(' OR ')));
  let totalLatency = res.latencyMs;

  // Agentic query-broadening fallback if combined condition+drugs yields 0 recruiting trials
  if ((!res.ok || !res.data?.studies?.length) && condition) {
    const fallbackRes = await fetchJson(buildUrl(condition, drugs[0]));
    totalLatency += fallbackRes.latencyMs;
    if (fallbackRes.ok && fallbackRes.data?.studies?.length) {
      res = fallbackRes;
    } else {
      const drugOnlyRes = await fetchJson(buildUrl('', drugs[0]));
      totalLatency += drugOnlyRes.latencyMs;
      if (drugOnlyRes.ok && drugOnlyRes.data?.studies?.length) {
        res = drugOnlyRes;
      }
    }
  }

  if (!res.ok || !res.data?.studies) {
    return { ok: false, latencyMs: totalLatency, totalCount: 0, studies: [] };
  }
  const studies = res.data.studies.map(s => {
    const p = s.protocolSection || {};
    const idMod = p.identificationModule || {};
    const stMod = p.statusModule || {};
    const dsMod = p.designModule || {};
    const cnMod = p.conditionsModule || {};
    const spMod = p.sponsorCollaboratorsModule || {};
    return {
      nctId: idMod.nctId,
      title: idMod.briefTitle,
      status: stMod.overallStatus,
      phases: dsMod.phases || ['N/A'],
      conditions: cnMod.conditions || [],
      sponsor: spMod.leadSponsor?.name || 'Sponsor unlisted',
      url: `https://clinicaltrials.gov/study/${idMod.nctId}`
    };
  });
  return { ok: true, latencyMs: totalLatency, totalCount: studies.length, studies };
}

async function fetchPubMedEvidence(drugs, condition) {
  const pairQuery = drugs.length >= 2
    ? `(${drugs.slice(0, 2).join(' AND ')}) AND (interaction OR adverse OR safety)`
    : `${drugs[0]} AND (${condition || 'adverse reaction OR pharmacovigilance'})`;
  const searchUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&term=${encodeURIComponent(pairQuery)}&retmax=5&sort=relevance&retmode=json`;
  const sRes = await fetchJson(searchUrl);
  if (!sRes.ok || !sRes.data?.esearchresult?.idlist?.length) {
    return { ok: false, latencyMs: sRes.latencyMs, articles: [] };
  }
  const ids = sRes.data.esearchresult.idlist;
  const sumUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&id=${ids.join(',')}&retmode=json`;
  const sumRes = await fetchJson(sumUrl);
  const articles = [];
  if (sumRes.ok && sumRes.data?.result) {
    for (const id of ids) {
      const item = sumRes.data.result[id];
      if (item && item.title) {
        articles.push({
          pmid: id,
          title: item.title,
          journal: item.fulljournalname || item.source || 'PubMed',
          pubDate: item.pubdate || '',
          url: `https://pubmed.ncbi.nlm.nih.gov/${id}/`
        });
      }
    }
  }
  return { ok: true, latencyMs: sRes.latencyMs + sumRes.latencyMs, articles };
}

function getKeywordsForDrug(drug) {
  const low = drug.toLowerCase().trim();
  const base = [low];
  if (DRUG_SYNONYMS[low]) {
    return Array.from(new Set([...base, ...DRUG_SYNONYMS[low]]));
  }
  return base;
}

function runAgenticSynthesis(drugProfiles, trials, pubmed, condition) {
  const trace = [];
  const drugs = drugProfiles.map(d => d.drug);

  trace.push({
    step: 1,
    agent: 'Regimen Planner',
    decision: drugs.length > 1
      ? `Detected ${drugs.length}-drug polypharmacy regimen (${drugs.join(' + ')}). Escalating to pairwise label cross-check & shared MedDRA adverse cluster analysis.`
      : `Single-drug deep safety & trial audit for ${drugs[0]}${condition ? ` in context of ${condition}` : ''}.`,
    status: 'completed'
  });

  // 1. Pairwise FDA label interaction cross-mentions
  const labelCrossMatches = [];
  for (let i = 0; i < drugProfiles.length; i++) {
    for (let j = 0; j < drugProfiles.length; j++) {
      if (i === j) continue;
      const source = drugProfiles[i];
      const target = drugProfiles[j];
      const text = source.label?.rawInteractionText || '';
      if (!text) continue;
      const kws = getKeywordsForDrug(target.drug);
      const matchedTerms = kws.filter(k => text.includes(k));
      if (matchedTerms.length > 0) {
        labelCrossMatches.push({
          fromDrug: source.drug,
          mentionsDrug: target.drug,
          matchedTerms,
          evidenceExcerpt: source.label.drugInteractions || source.label.boxedWarning || source.label.warnings
        });
      }
    }
  }

  // 2. Shared MedDRA reaction clusters across drugs
  const reactionMap = new Map();
  for (const dp of drugProfiles) {
    for (const rx of dp.topReactions) {
      if (!reactionMap.has(rx.term)) {
        reactionMap.set(rx.term, []);
      }
      reactionMap.get(rx.term).push({ drug: dp.drug, count: rx.count });
    }
  }

  const sharedReactions = [];
  for (const [term, hits] of reactionMap.entries()) {
    if (hits.length >= 2) {
      const totalCount = hits.reduce((acc, h) => acc + h.count, 0);
      sharedReactions.push({ term, drugCount: hits.length, totalCount, hits });
    }
  }
  sharedReactions.sort((a, b) => (b.drugCount - a.drugCount) || (b.totalCount - a.totalCount));

  trace.push({
    step: 2,
    agent: 'Pharmacovigilance Signal Engine',
    decision: `Queried ${drugProfiles.length} FDA FAERS & Label endpoints. Found ${labelCrossMatches.length} explicit FDA label cross-interaction signal(s) and ${sharedReactions.length} overlapping MedDRA adverse reaction clusters.`,
    status: 'completed'
  });

  // 3. Deterministic + Explainable Risk Score (0-100)
  const boxedCount = drugProfiles.filter(d => d.label?.boxedWarning).length;
  const avgSerious = drugProfiles.length
    ? drugProfiles.reduce((acc, d) => acc + d.seriousRatio, 0) / drugProfiles.length
    : 0;

  const labelScore = Math.min(35, labelCrossMatches.length * 18);
  const sharedScore = Math.min(25, sharedReactions.slice(0, 6).length * 4.5);
  const boxedScore = Math.min(20, boxedCount * 10);
  const seriousScore = Math.min(20, Math.round((avgSerious / 100) * 25));

  const riskScore = Math.min(98, Math.round(labelScore + sharedScore + boxedScore + seriousScore));
  let riskTier = 'LOW';
  if (riskScore >= 70) riskTier = 'CRITICAL';
  else if (riskScore >= 45) riskTier = 'HIGH';
  else if (riskScore >= 22) riskTier = 'MODERATE';

  trace.push({
    step: 3,
    agent: 'Conflict & Risk Adjudicator',
    decision: `Computed composite risk score ${riskScore}/100 (${riskTier}): Label match=${Math.round(labelScore)}, Shared FAERS=${Math.round(sharedScore)}, Boxed warnings=${Math.round(boxedScore)}, Serious ratio=${Math.round(seriousScore)}.`,
    status: 'completed'
  });

  // 4. Actionable clinical checkpoints & trial escalation
  const checkpoints = [];
  if (labelCrossMatches.length > 0) {
    checkpoints.push(`FDA Label Cross-Alert: ${labelCrossMatches.map(m => `${m.fromDrug} label flags ${m.mentionsDrug} (${m.matchedTerms.slice(0, 2).join(', ')})`).slice(0, 3).join('; ')}.`);
  }
  if (boxedCount > 0) {
    checkpoints.push(`Boxed Warning Active on ${drugProfiles.filter(d => d.label?.boxedWarning).map(d => d.drug).join(', ')} — verify indication & baseline labs before co-prescribing.`);
  }
  if (sharedReactions.length > 0) {
    checkpoints.push(`Top Overlapping Adverse Events to monitor: ${sharedReactions.slice(0, 4).map(r => r.term).join(', ')}.`);
  }
  if (avgSerious > 40) {
    checkpoints.push(`High FAERS Seriousness Ratio (${avgSerious.toFixed(1)}% average serious reports across selected agents) — consider dose titration or gastro/renal protection.`);
  }
  if (!checkpoints.length) {
    checkpoints.push('No major cross-label conflict detected across queried FDA records; verify patient renal/hepatic baseline and allergies.');
  }

  trace.push({
    step: 4,
    agent: 'Evidence & Trial Escalation',
    decision: `Linked ${trials.studies.length} recruiting ClinicalTrials.gov studies and ${pubmed.articles.length} PubMed citations for clinician verification. Stopping with ${riskTier} alert.`,
    status: 'completed'
  });

  return {
    riskScore,
    riskTier,
    breakdown: {
      labelMatch: Math.round(labelScore),
      sharedFaers: Math.round(sharedScore),
      boxedWarnings: Math.round(boxedScore),
      seriousOutcomes: Math.round(seriousScore)
    },
    labelCrossMatches,
    sharedReactions: sharedReactions.slice(0, 10),
    checkpoints,
    trace
  };
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*'
  });
  res.end(JSON.stringify(payload));
}

const server = http.createServer(async (req, res) => {
  const parsed = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    return res.end();
  }

  if (parsed.pathname === '/api/health' && req.method === 'GET') {
    return sendJson(res, 200, {
      status: 'ok',
      service: 'PharmacoGuard 2036',
      sources: ['openFDA Drug Event API', 'openFDA Drug Label API', 'ClinicalTrials.gov API v2', 'NCBI PubMed E-utilities'],
      timestamp: new Date().toISOString()
    });
  }

  if (parsed.pathname === '/api/analyze' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', async () => {
      const totalStart = Date.now();
      try {
        const input = JSON.parse(body || '{}');
        const rawDrugs = Array.isArray(input.drugs) ? input.drugs : [];
        const drugs = rawDrugs.map(d => String(d).trim()).filter(Boolean).slice(0, 4);
        const condition = String(input.condition || '').trim();

        if (!drugs.length) {
          return sendJson(res, 400, { error: 'Provide at least 1 drug name.' });
        }

        const [drugProfiles, trials, pubmed] = await Promise.all([
          Promise.all(drugs.map(inspectDrugOpenFDA)),
          fetchClinicalTrials(drugs, condition),
          fetchPubMedEvidence(drugs, condition)
        ]);

        const synthesis = runAgenticSynthesis(drugProfiles, trials, pubmed, condition);
        const totalMs = Date.now() - totalStart;
        const anyLive = drugProfiles.some(d => d.liveSuccess) || trials.ok || pubmed.ok;

        return sendJson(res, 200, {
          query: { drugs, condition },
          mode: anyLive ? 'LIVE_PUBLIC_APIS' : 'API_UNREACHABLE',
          totalLatencyMs: totalMs,
          timestamp: new Date().toISOString(),
          drugProfiles,
          trials,
          pubmed,
          synthesis
        });
      } catch (err) {
        return sendJson(res, 500, { error: err.message });
      }
    });
    return;
  }

  // Static file serving
  let reqPath = parsed.pathname === '/' ? '/index.html' : parsed.pathname;
  const filePath = path.join(PUBLIC_DIR, path.normalize(reqPath));
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }
  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404);
      return res.end('Not found');
    }
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(content);
  });
});

server.listen(PORT, () => {
  console.log(`PharmacoGuard 2036 running at http://localhost:${PORT}`);
});
