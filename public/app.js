const form = document.getElementById('analyzeForm');
const drugsInput = document.getElementById('drugsInput');
const conditionInput = document.getElementById('conditionInput');
const runBtn = document.getElementById('runBtn');
const exportBtn = document.getElementById('exportBtn');
const loadingBanner = document.getElementById('loadingBanner');
const errorBanner = document.getElementById('errorBanner');
const resultsGrid = document.getElementById('resultsGrid');
const modePill = document.getElementById('modePill');

let lastPayload = null;

function esc(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function renderGauge(score, tier) {
  const color = tier === 'CRITICAL' || tier === 'HIGH' ? '#dc2626' : (tier === 'MODERATE' ? '#d97706' : '#059669');
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  return `
    <svg width="160" height="160" viewBox="0 0 160 160" role="img" aria-label="Risk Score ${score}">
      <circle cx="80" cy="80" r="${radius}" fill="none" stroke="#e2e8f0" stroke-width="14"></circle>
      <circle cx="80" cy="80" r="${radius}" fill="none" stroke="${color}" stroke-width="14"
        stroke-dasharray="${circumference}" stroke-dashoffset="${offset}"
        stroke-linecap="round" transform="rotate(-90 80 80)"></circle>
      <text x="80" y="76" text-anchor="middle" font-size="30" font-weight="800" fill="#0f172a">${score}</text>
      <text x="80" y="98" text-anchor="middle" font-size="11" font-weight="700" fill="#64748b">OUT OF 100</text>
    </svg>
  `;
}

function renderSharedReactionsChart(reactions) {
  if (!reactions.length) {
    return '<p class="muted">No overlapping MedDRA adverse reactions across 2+ drugs (or single-drug audit selected).</p>';
  }
  const top = reactions.slice(0, 7);
  const maxVal = Math.max(...top.map(r => r.totalCount), 1);
  const rowH = 34;
  const height = top.length * rowH + 18;
  const bars = top.map((r, idx) => {
    const y = idx * rowH + 8;
    const width = Math.max(12, Math.round((r.totalCount / maxVal) * 210));
    const drugsLabel = `${r.drugCount} drugs`;
    return `
      <g transform="translate(0, ${y})">
        <text x="0" y="15" font-size="11.5" font-weight="600" fill="#0f172a">${esc(r.term.slice(0, 22))}</text>
        <rect x="175" y="3" width="${width}" height="16" rx="4" fill="#dc2626" opacity="0.88"></rect>
        <text x="${182 + width}" y="15" font-size="11" font-weight="700" fill="#334155">${r.totalCount.toLocaleString()} (${drugsLabel})</text>
      </g>
    `;
  }).join('');
  return `<svg width="100%" viewBox="0 0 560 ${height}">${bars}</svg>`;
}

function renderResults(data) {
  lastPayload = data;
  exportBtn.disabled = false;
  resultsGrid.classList.remove('hidden');

  modePill.textContent = data.mode === 'LIVE_PUBLIC_APIS'
    ? `LIVE PUBLIC APIS • ${data.totalLatencyMs} ms`
    : 'API UNREACHABLE';

  const syn = data.synthesis;
  document.getElementById('tierBadge').className = `tier-badge tier-${syn.riskTier}`;
  document.getElementById('tierBadge').textContent = `${syn.riskTier} RISK`;
  document.getElementById('gaugeSvgWrap').innerHTML = renderGauge(syn.riskScore, syn.riskTier);

  const b = syn.breakdown;
  const items = [
    { label: 'FDA Label Cross-Interaction', val: b.labelMatch, max: 35 },
    { label: 'Shared FAERS Reaction Clusters', val: b.sharedFaers, max: 25 },
    { label: 'FDA Boxed Warning Load', val: b.boxedWarnings, max: 20 },
    { label: 'FAERS Serious Outcome Ratio', val: b.seriousOutcomes, max: 20 }
  ];
  document.getElementById('breakdownBars').innerHTML = items.map(it => {
    const pct = Math.min(100, Math.round((it.val / it.max) * 100));
    return `
      <div class="bar-row">
        <div class="bar-label"><span>${it.label}</span><span>${it.val} / ${it.max}</span></div>
        <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
      </div>
    `;
  }).join('');

  document.getElementById('metaStrip').innerHTML = `
    <span>Regimen: <strong>${esc(data.query.drugs.join(' + '))}</strong></span>
    <span>Total Latency: <strong>${data.totalLatencyMs} ms</strong></span>
    <span>Trials: <strong>${data.trials.studies.length}</strong> | PubMed: <strong>${data.pubmed.articles.length}</strong></span>
  `;

  document.getElementById('checkpointsList').innerHTML = syn.checkpoints.map(c => `<li>${esc(c)}</li>`).join('');
  document.getElementById('crossMatchesBox').innerHTML = syn.labelCrossMatches.slice(0, 3).map(m => `
    <div class="cross-match-item">
      <strong>${esc(m.fromDrug.toUpperCase())} FDA Label mentions ${esc(m.mentionsDrug.toUpperCase())}</strong>
      (matched: ${esc(m.matchedTerms.join(', '))})<br/>
      <span class="muted">${esc((m.evidenceExcerpt || '').slice(0, 210))}...</span>
    </div>
  `).join('');

  document.getElementById('latencyBadge').textContent = `Executed in ${data.totalLatencyMs} ms across 4 official biomedical APIs`;
  document.getElementById('traceTimeline').innerHTML = syn.trace.map(t => `
    <div class="trace-step">
      <div class="step-num">Step ${t.step}</div>
      <div class="agent-name">${esc(t.agent)}</div>
      <div>${esc(t.decision)}</div>
    </div>
  `).join('');

  document.getElementById('reactionsChartWrap').innerHTML = renderSharedReactionsChart(syn.sharedReactions);

  document.getElementById('drugProfilesList').innerHTML = data.drugProfiles.map(dp => `
    <div class="profile-item">
      <div class="profile-head">
        <strong>${esc(dp.drug.toUpperCase())} ${dp.label ? `(${esc(dp.label.pharmClass)})` : ''}</strong>
        <span class="small muted">${dp.liveSuccess ? 'LIVE FDA DATA' : 'NO DATA'}</span>
      </div>
      <div class="profile-stats">
        FAERS Reports: <strong>${dp.totalEvents.toLocaleString()}</strong> •
        Serious Outcomes: <strong>${dp.seriousEvents.toLocaleString()} (${dp.seriousRatio}%)</strong> •
        Latency: ${dp.latencies.fdaLabelMs} ms
      </div>
      ${dp.label?.boxedWarning ? `<div class="boxed-alert"><strong>FDA Boxed Warning:</strong> ${esc(dp.label.boxedWarning.slice(0, 180))}...</div>` : ''}
    </div>
  `).join('');

  const trialsHtml = data.trials.studies.length
    ? data.trials.studies.map(s => `
      <div class="evidence-item">
        <a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.nctId)}: ${esc(s.title)}</a>
        <div class="evidence-meta">Phase: ${esc(s.phases.join(', '))} • Status: ${esc(s.status)} • Sponsor: ${esc(s.sponsor)}</div>
      </div>
    `).join('')
    : '<p class="muted">No active recruiting trials matched this exact query.</p>';
  document.getElementById('trialsList').innerHTML = trialsHtml;

  const pubHtml = data.pubmed.articles.length
    ? data.pubmed.articles.map(a => `
      <div class="evidence-item">
        <a href="${esc(a.url)}" target="_blank" rel="noopener">PMID ${esc(a.pmid)}: ${esc(a.title)}</a>
        <div class="evidence-meta">${esc(a.journal)} (${esc(a.pubDate)})</div>
      </div>
    `).join('')
    : '<p class="muted">No PubMed citations returned for this query.</p>';
  document.getElementById('pubmedList').innerHTML = pubHtml;
}

async function runAudit() {
  const drugs = drugsInput.value.split(',').map(s => s.trim()).filter(Boolean).slice(0, 4);
  const condition = conditionInput.value.trim();
  if (!drugs.length) return;

  loadingBanner.classList.remove('hidden');
  errorBanner.classList.add('hidden');
  runBtn.disabled = true;

  try {
    const res = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ drugs, condition })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Analysis failed');
    renderResults(data);
  } catch (err) {
    errorBanner.textContent = `Error: ${err.message}`;
    errorBanner.classList.remove('hidden');
  } finally {
    loadingBanner.classList.add('hidden');
    runBtn.disabled = false;
  }
}

document.querySelectorAll('.chip').forEach(btn => {
  btn.addEventListener('click', () => {
    drugsInput.value = btn.dataset.drugs;
    conditionInput.value = btn.dataset.cond;
    runAudit();
  });
});

form.addEventListener('submit', e => {
  e.preventDefault();
  runAudit();
});

exportBtn.addEventListener('click', () => {
  if (!lastPayload) return;
  const blob = new Blob([JSON.stringify(lastPayload, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `pharmaguard-audit-${Date.now()}.json`;
  a.click();
});

// Auto-run default preset on load for instant live verification
window.addEventListener('DOMContentLoaded', runAudit);
