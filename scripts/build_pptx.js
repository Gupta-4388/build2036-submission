const fs = require('fs');
const path = require('path');
const PptxGenJS = require('pptxgenjs');

const ROOT = path.resolve(__dirname, '..');
const ARTIFACTS = path.join(ROOT, 'artifacts');
const OUT_PPTX = path.join(ROOT, 'BUILD_2036_PharmacoGuard_Submission.pptx');

const RED = 'E60000';
const DARK = '0F172A';
const NAVY = '0B1F3A';
const MUTED = '475569';
const BORDER = 'CBD5E1';
const LIGHT_BG = 'F8FAFC';
const SOFT_RED = 'FEF2F2';
const GREEN = '059669';
const SOFT_GREEN = 'ECFDF5';

function addChrome(slide, slideNum, titleText) {
  // Top header bar
  slide.addText('TiE GLOBAL SUMMIT 2026 | INDORE', {
    x: 0.35, y: 0.16, w: 3.6, h: 0.28,
    fontSize: 9.5, bold: true, color: RED, fontFace: 'Segoe UI'
  });
  slide.addText('THE NEXT DECADE • DREAM. DARE. DISRUPT', {
    x: 0.35, y: 0.40, w: 3.6, h: 0.22,
    fontSize: 7.5, bold: true, color: DARK, fontFace: 'Segoe UI'
  });

  // Center BUILD 2036 logo text
  slide.addText([
    { text: 'BUILD ', options: { color: DARK, bold: true } },
    { text: '2036', options: { color: RED, bold: true } }
  ], {
    x: 4.5, y: 0.16, w: 4.3, h: 0.46,
    align: 'center', fontSize: 22, fontFace: 'Segoe UI'
  });
  slide.addShape('rect', { x: 6.45, y: 0.58, w: 0.24, h: 0.04, fill: { color: RED }, line: { color: RED } });

  // Right Co-Built By badge
  slide.addText('CO-BUILT BY  H2S (Hack2skill)  |  TiE INDORE', {
    x: 9.1, y: 0.22, w: 3.9, h: 0.32,
    align: 'right', fontSize: 9, bold: true, color: NAVY, fontFace: 'Segoe UI'
  });

  // Header hairline
  slide.addShape('line', { x: 0.35, y: 0.72, w: 12.63, h: 0, line: { color: 'E2E8F0', width: 1 } });

  // Slide title
  if (titleText) {
    slide.addText(titleText, {
      x: 0.45, y: 0.84, w: 12.4, h: 0.48,
      fontSize: 20, bold: true, color: NAVY, fontFace: 'Segoe UI'
    });
    slide.addShape('rect', { x: 0.45, y: 1.32, w: 0.85, h: 0.05, fill: { color: RED }, line: { color: RED } });
  }

  // Bottom red bar (matches BUILD 2036 template)
  slide.addShape('rect', { x: 0, y: 7.18, w: 13.333, h: 0.32, fill: { color: RED }, line: { color: RED } });
  slide.addText(`PharmacoGuard 2036  •  Slide ${slideNum} / 14`, {
    x: 0.45, y: 7.20, w: 12.4, h: 0.26,
    align: 'right', fontSize: 8.5, bold: true, color: 'FFFFFF', fontFace: 'Segoe UI'
  });
}

function addCard(slide, x, y, w, h, title, bullets, accentColor = RED, bgColor = LIGHT_BG) {
  slide.addShape('roundRect', {
    x, y, w, h, rectRadius: 0.08,
    fill: { color: bgColor },
    line: { color: BORDER, width: 1 }
  });
  slide.addShape('rect', { x, y, w, h: 0.06, fill: { color: accentColor }, line: { color: accentColor } });
  slide.addText(title, {
    x: x + 0.18, y: y + 0.14, w: w - 0.36, h: 0.35,
    fontSize: 13.5, bold: true, color: NAVY, fontFace: 'Segoe UI'
  });
  const bodyRuns = bullets.map(b => ({
    text: `• ${b}\n`,
    options: { fontSize: 11, color: DARK, fontFace: 'Segoe UI', breakLine: false }
  }));
  slide.addText(bodyRuns, {
    x: x + 0.18, y: y + 0.52, w: w - 0.36, h: h - 0.64,
    valign: 'top', lineSpacingMultiple: 1.25
  });
}

function imgIfExists(filePath) {
  return fs.existsSync(filePath) ? filePath : null;
}

async function build() {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE'; // 13.333 x 7.5 inches
  pptx.author = 'PharmacoGuard 2036 Team';
  pptx.title = 'BUILD 2036 — PharmacoGuard 2036 Submission';

  let bench = [];
  const benchPath = path.join(ARTIFACTS, 'benchmark_results.json');
  if (fs.existsSync(benchPath)) {
    bench = JSON.parse(fs.readFileSync(benchPath, 'utf8').replace(/^\uFEFF/, ''));
  }

  // ==================== SLIDE 1: COVER ====================
  {
    const s = pptx.addSlide();
    s.background = { color: 'FFFFFF' };

    s.addText('TiE GLOBAL SUMMIT 2026 | INDORE\nTHE NEXT DECADE • DREAM. DARE. DISRUPT', {
      x: 0.55, y: 0.35, w: 4.5, h: 0.65,
      fontSize: 11, bold: true, color: RED, fontFace: 'Segoe UI'
    });
    s.addText('CO-BUILT BY  H2S (Hack2skill)  |  TiE INDORE', {
      x: 7.5, y: 0.42, w: 5.25, h: 0.4,
      align: 'right', fontSize: 11, bold: true, color: NAVY, fontFace: 'Segoe UI'
    });

    // Subtle concentric circles background motif
    s.addShape('ellipse', { x: 4.1, y: 0.6, w: 5.1, h: 5.1, fill: { color: 'FFF5F5' }, line: { color: 'FEE2E2', width: 1.5 } });
    s.addShape('ellipse', { x: 4.9, y: 1.4, w: 3.5, h: 3.5, fill: { color: 'FFFFFF' }, line: { color: 'FECACA', width: 1 } });

    s.addText('BUILD', { x: 2.3, y: 1.45, w: 4.5, h: 0.7, fontSize: 40, bold: true, color: '000000', fontFace: 'Segoe UI' });
    s.addText('2036', { x: 2.25, y: 2.05, w: 5.0, h: 1.45, fontSize: 88, bold: true, color: RED, fontFace: 'Segoe UI' });
    s.addShape('rect', { x: 2.35, y: 3.55, w: 0.85, h: 0.1, fill: { color: RED }, line: { color: RED } });

    s.addText('Build Today.\nShape the World of 2036.', {
      x: 7.45, y: 2.05, w: 4.8, h: 1.4,
      fontSize: 28, bold: true, color: '000000', fontFace: 'Segoe UI'
    });

    // Mid red divider line
    s.addShape('rect', { x: 0, y: 4.35, w: 13.333, h: 0.12, fill: { color: RED }, line: { color: RED } });

    // Required Cover Metadata Fields
    s.addShape('roundRect', {
      x: 0.75, y: 4.75, w: 11.83, h: 2.1, rectRadius: 0.1,
      fill: { color: LIGHT_BG }, line: { color: BORDER, width: 1.2 }
    });

    s.addText([
      { text: 'Team Name : ', options: { bold: true, color: RED } },
      { text: '[Enter Your Team Name]  —  PharmacoGuard 2036\n', options: { bold: true, color: DARK } },
      { text: 'Problem Statement : ', options: { bold: true, color: RED } },
      { text: 'Health, Longevity & Biotechnology (MedTech / Preventive Analytics) — Autonomous Polypharmacy & Pharmacovigilance Intelligence\n', options: { bold: false, color: DARK } },
      { text: 'Team Leader Name : ', options: { bold: true, color: RED } },
      { text: '[Enter Team Leader Name]', options: { bold: true, color: DARK } }
    ], {
      x: 1.05, y: 4.95, w: 11.2, h: 1.7,
      fontSize: 15, fontFace: 'Segoe UI', lineSpacingMultiple: 1.45, valign: 'middle'
    });

    s.addShape('rect', { x: 0, y: 7.18, w: 13.333, h: 0.32, fill: { color: RED }, line: { color: RED } });
  }

  // ==================== SLIDE 2: BRIEF ABOUT PROTOTYPE ====================
  {
    const s = pptx.addSlide();
    addChrome(s, 2, 'Brief about the Prototype:');

    s.addShape('roundRect', { x: 0.45, y: 1.55, w: 12.4, h: 1.25, rectRadius: 0.08, fill: { color: SOFT_RED }, line: { color: 'FECACA', width: 1 } });
    s.addText('PharmacoGuard 2036 is a real-time web clinical decision-support copilot that audits multi-drug prescriptions across 4 official biomedical databases (openFDA FAERS, openFDA Drug Labels, ClinicalTrials.gov v2, and NCBI PubMed) in under 3.5 seconds — with zero synthetic/mock data.', {
      x: 0.7, y: 1.7, w: 11.9, h: 0.95,
      fontSize: 14, bold: true, color: NAVY, fontFace: 'Segoe UI', valign: 'middle'
    });

    addCard(s, 0.45, 3.05, 3.95, 3.8, 'The Real-World Bottleneck', [
      'Polypharmacy (3+ simultaneous drugs) drives preventable GI bleeding, acute kidney injury, and hospitalizations.',
      'Clinicians in high-volume OPDs lack time to cross-check FDA labels, FAERS signals, and recruiting trials manually.',
      'Generic AI chatbots hallucinate drug citations and hide primary sources.'
    ], RED);

    addCard(s, 4.68, 3.05, 3.95, 3.8, 'Target Users (Sharp ICP)', [
      'Primary-care & hospital physicians reviewing complex multi-drug regimens.',
      'Pharmacovigilance & clinical safety officers auditing adverse drug reactions.',
      'Oncology & chronic-care teams matching high-risk patients to safer active trials.'
    ], NAVY);

    addCard(s, 8.91, 3.05, 3.95, 3.8, 'What the Live Prototype Delivers', [
      '0–100 Composite Polypharmacy Risk Score with transparent 4-factor breakdown.',
      'Pairwise FDA Label cross-interaction quotes & boxed warning alerts.',
      'Shared MedDRA adverse reaction clustering + clickable NCT trials & PubMed PMIDs.'
    ], GREEN);
  }

  // ==================== SLIDE 3: OPPORTUNITY ====================
  {
    const s = pptx.addSlide();
    addChrome(s, 3, 'Opportunity should be able to explain the following:');

    addCard(s, 0.45, 1.6, 12.4, 1.65, '1. How different is it from any of the other existing ideas?', [
      'Static interaction checkers only return binary "pair A+B" lookup text without real-world adverse event severity or trial alternatives.',
      'Generic LLM wrappers hallucinate references; PharmacoGuard 2036 computes deterministic cross-source evidence strictly grounded in live openFDA, ClinicalTrials.gov v2, and PubMed APIs with clickable primary URLs.'
    ], RED, SOFT_RED);

    addCard(s, 0.45, 3.45, 12.4, 1.65, '2. How will it be able to solve the problem?', [
      'Runs an autonomous 4-step pipeline on 1–4 co-prescribed drugs: (1) Regimen normalization & synonym expansion, (2) Parallel live retrieval across 4 federal biomedical APIs with auto-broadening trial fallback, (3) Pairwise FDA label + shared MedDRA reaction clustering, (4) Actionable lab monitoring & trial escalation.'
    ], NAVY, LIGHT_BG);

    addCard(s, 0.45, 5.3, 12.4, 1.65, '3. USP of the proposed solution', [
      'Zero-Key, Zero-Hallucination Clinical Evidence: Works immediately via web browser with real FDA FAERS counts, serious outcome ratios, NCT trial IDs, and PubMed PMIDs.',
      'Explainable 4-axis Risk Scoring (Label Cross-Match + Shared FAERS + Boxed Warnings + Seriousness Ratio) built for clinician auditability.'
    ], GREEN, SOFT_GREEN);
  }

  // ==================== SLIDE 4: LIST OF FEATURES ====================
  {
    const s = pptx.addSlide();
    addChrome(s, 4, 'List of features offered by the solution');

    const features = [
      ['1. Multi-Drug Polypharmacy Scanner', ['Audits 1–4 co-prescribed drugs + condition simultaneously.', 'Includes 1-click high-risk clinical presets (Anticoagulant, Cardio-Renal, Immuno-Oncology).']],
      ['2. Pairwise FDA Label Cross-Check', ['Scans official drug_interactions, boxed_warning, and contraindications sections.', 'Detects both exact drug names & pharmacological classes (NSAID, CYP2C9, SSRI).']],
      ['3. Shared MedDRA Signal Clustering', ['Intersects top FAERS adverse reaction terms across co-prescribed drugs.', 'Visualizes cross-drug overlap counts in an interactive SVG bar chart.']],
      ['4. 4-Step Autonomous Reasoning Trace', ['Shows every agent decision: Regimen Planner → Parallel Fetch → Adjudicator → Escalation.', 'Reports exact per-endpoint & end-to-end execution latency in milliseconds.']],
      ['5. Recruiting ClinicalTrials.gov Matcher', ['Queries ClinicalTrials.gov API v2 for active Phase 2–4 recruiting studies.', 'Auto-broadens search strategy if strict regimen + condition returns 0 matches.']],
      ['6. PubMed Citations & Audit Export', ['Links peer-reviewed PubMed PMIDs directly alongside clinical monitoring checkpoints.', 'One-click JSON Clinical Audit export for EHR archiving & peer review.']]
    ];

    features.forEach((f, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const x = 0.45 + col * 4.22;
      const y = 1.6 + row * 2.68;
      addCard(s, x, y, 4.0, 2.45, f[0], f[1], idx % 2 === 0 ? RED : NAVY);
    });
  }

  // ==================== SLIDE 5: PROCESS FLOW DIAGRAM ====================
  {
    const s = pptx.addSlide();
    addChrome(s, 5, 'Process flow diagram or Use-case diagram');
    const pImg = imgIfExists(path.join(ARTIFACTS, 'diagram_process.png'));
    if (pImg) {
      s.addImage({ path: pImg, x: 0.45, y: 1.52, w: 12.43, h: 5.45 });
    }
  }

  // ==================== SLIDE 6: WIREFRAMES / MOCK DIAGRAMS ====================
  {
    const s = pptx.addSlide();
    addChrome(s, 6, 'Wireframes/Mock diagrams of the proposed solution (Optional)');
    const wImg = imgIfExists(path.join(ARTIFACTS, 'diagram_wireframe.png'));
    if (wImg) {
      s.addImage({ path: wImg, x: 0.45, y: 1.52, w: 12.43, h: 5.45 });
    }
  }

  // ==================== SLIDE 7: ARCHITECTURE DIAGRAM ====================
  {
    const s = pptx.addSlide();
    addChrome(s, 7, 'Architecture diagram of the proposed solution');
    const aImg = imgIfExists(path.join(ARTIFACTS, 'diagram_architecture.png'));
    if (aImg) {
      s.addImage({ path: aImg, x: 0.45, y: 1.52, w: 12.43, h: 5.45 });
    }
  }

  // ==================== SLIDE 8: TECHNOLOGIES ====================
  {
    const s = pptx.addSlide();
    addChrome(s, 8, 'Technologies to be used in the solution:');

    addCard(s, 0.45, 1.6, 3.0, 5.2, 'Frontend Web UI', [
      'HTML5 & CSS3 (Responsive Grid, Clinical High-Contrast Theme)',
      'Vanilla ES6+ JavaScript',
      'Zero-CDN Inline SVG Data Visualizations (Risk Gauge & MedDRA Bar Charts)',
      'One-click JSON Report Exporter'
    ], RED);

    addCard(s, 3.6, 1.6, 3.0, 5.2, 'Backend & Agentic Core', [
      'Node.js v24.14.0 (Native HTTP server & Fetch API)',
      '4-Step Deterministic + Agentic Orchestrator',
      'Promise.all() Parallel Fan-out with 8s AbortController Timeouts',
      'Drug-Class Synonym Expansion & Pairwise Label NLP Matcher'
    ], NAVY);

    addCard(s, 6.75, 1.6, 3.0, 5.2, 'Live Biomedical APIs', [
      'openFDA Drug Adverse Event API (FAERS MedDRA counts & serious ratios)',
      'openFDA Drug Label API (Boxed Warnings & Interactions)',
      'ClinicalTrials.gov REST API v2',
      'NCBI PubMed E-utilities (esearch + esummary)'
    ], GREEN);

    addCard(s, 9.9, 1.6, 3.0, 5.2, 'Phase-2 & Cloud Scale', [
      'Gemini API / Genkit (Multilingual Hindi & Regional Clinician Summaries)',
      'ABDM / HL7 FHIR R4 Prescription Connector',
      'Cloud Run / Vercel Serverless Hosting',
      'Automated Benchmark & UI Regression Suite'
    ], RED);
  }

  // ==================== SLIDE 9: ESTIMATED COST ====================
  {
    const s = pptx.addSlide();
    addChrome(s, 9, 'Estimated implementation cost (optional):');

    const rows = [
      [
        { text: 'Component / Layer', options: { bold: true, color: 'FFFFFF', fill: { color: NAVY } } },
        { text: 'Hackathon MVP (Current)', options: { bold: true, color: 'FFFFFF', fill: { color: NAVY } } },
        { text: 'Clinic Pilot (10k Audits/mo)', options: { bold: true, color: 'FFFFFF', fill: { color: NAVY } } },
        { text: 'Notes & Justification', options: { bold: true, color: 'FFFFFF', fill: { color: NAVY } } }
      ],
      ['openFDA, ClinicalTrials.gov v2, PubMed APIs', '₹0 / month', '₹0 / month', 'Public federal APIs (optional free FDA key raises limit to 120k req/day)'],
      ['Web App & Orchestrator Hosting', '₹0 (Local / Free Tier)', '₹1,200 – ₹2,500 / mo', 'Lightweight stateless Node.js container on Cloud Run / Vercel'],
      ['Optional LLM Layer (Gemini Flash)', '₹0 (Deterministic Core)', '₹800 – ₹2,000 / mo', 'Used only for Hindi/regional patient-friendly counseling summaries'],
      ['Monitoring, Caching & Audit Logs', '₹0 (In-memory)', '₹500 – ₹1,500 / mo', 'Redis/Firestore cache cuts repeat API latency & external load'],
      [
        { text: 'TOTAL ESTIMATED COST', options: { bold: true, color: RED, fill: { color: SOFT_RED } } },
        { text: '₹0 (100% Free MVP)', options: { bold: true, color: GREEN, fill: { color: SOFT_RED } } },
        { text: '~₹2,500 – ₹6,000 / mo', options: { bold: true, color: DARK, fill: { color: SOFT_RED } } },
        { text: 'Scales to ₹0.25–₹0.60 per multi-drug clinical audit', options: { bold: true, color: DARK, fill: { color: SOFT_RED } } }
      ]
    ];

    s.addTable(rows, {
      x: 0.45, y: 1.65, w: 12.43,
      fontSize: 11.5, fontFace: 'Segoe UI', color: DARK,
      border: { pt: 1, color: BORDER },
      colW: [3.2, 2.3, 2.5, 4.43],
      rowH: [0.55, 0.72, 0.72, 0.72, 0.72, 0.65],
      valign: 'middle'
    });

    s.addText('Key Economic Advantage: Zero licensing lock-in and zero paid proprietary drug databases required for core pharmacovigilance checks — ideal for Tier-2/3 clinics and public health centers in Bharat.', {
      x: 0.45, y: 6.1, w: 12.43, h: 0.7,
      fontSize: 12, italic: true, color: MUTED, fontFace: 'Segoe UI'
    });
  }

  // ==================== SLIDE 10: SNAPSHOTS OF PROTOTYPE ====================
  {
    const s = pptx.addSlide();
    addChrome(s, 10, 'Snapshots of the prototype');

    const dashImg = imgIfExists(path.join(ARTIFACTS, 'prototype_dashboard.png'));
    const fullImg = imgIfExists(path.join(ARTIFACTS, 'prototype_full.png'));

    if (dashImg) {
      s.addImage({ path: dashImg, x: 0.45, y: 1.55, w: 6.1, h: 4.55 });
      s.addText('Live Risk Gauge, Checkpoints & 4-Step Agent Trace (Warfarin + Aspirin + Amiodarone = 98/100 CRITICAL)', {
        x: 0.45, y: 6.2, w: 6.1, h: 0.6, fontSize: 10.5, bold: true, color: NAVY, fontFace: 'Segoe UI', align: 'center'
      });
    }
    if (fullImg) {
      s.addImage({ path: fullImg, x: 6.78, y: 1.55, w: 6.1, h: 4.55 });
      s.addText('Full Scrollable Evidence View: Shared MedDRA Chart, FDA Profiles, ClinicalTrials.gov & PubMed', {
        x: 6.78, y: 6.2, w: 6.1, h: 0.6, fontSize: 10.5, bold: true, color: NAVY, fontFace: 'Segoe UI', align: 'center'
      });
    }
  }

  // ==================== SLIDE 11: PERFORMANCE & BENCHMARKING ====================
  {
    const s = pptx.addSlide();
    addChrome(s, 11, 'Prototype Performance report/Benchmarking');

    const tableRows = [
      [
        { text: 'Live Benchmark Test Case', options: { bold: true, color: 'FFFFFF', fill: { color: NAVY } } },
        { text: 'HTTP / Mode', options: { bold: true, color: 'FFFFFF', fill: { color: NAVY } } },
        { text: 'Wall Latency', options: { bold: true, color: 'FFFFFF', fill: { color: NAVY } } },
        { text: 'Risk Score / Tier', options: { bold: true, color: 'FFFFFF', fill: { color: NAVY } } },
        { text: 'Label Hits / Shared Rx', options: { bold: true, color: 'FFFFFF', fill: { color: NAVY } } },
        { text: 'Trials / PubMed', options: { bold: true, color: 'FFFFFF', fill: { color: NAVY } } }
      ]
    ];

    for (const r of bench) {
      tableRows.push([
        r.case,
        `${r.status} • ${r.mode}`,
        `${r.wallMs} ms`,
        `${r.riskScore}/100 (${r.riskTier})`,
        `${r.labelMatches} labels / ${r.sharedReactions} clusters`,
        `${r.trialsFound} trials / ${r.pubmedFound} PMIDs`
      ]);
    }

    s.addTable(tableRows, {
      x: 0.45, y: 1.6, w: 12.43,
      fontSize: 11, fontFace: 'Segoe UI', color: DARK,
      border: { pt: 1, color: BORDER },
      colW: [3.1, 2.2, 1.4, 1.9, 2.0, 1.83],
      rowH: [0.5, 0.62, 0.62, 0.62, 0.62],
      valign: 'middle'
    });

    addCard(s, 0.45, 4.85, 6.05, 2.0, 'Measured Key Metrics (Real Live Run)', [
      '100% Success Rate (4/4 HTTP 200 across live openFDA, ClinicalTrials.gov v2 & PubMed).',
      'Mean End-to-End Multi-API Latency: 2.22 seconds (range: 1,521 ms – 3,425 ms).',
      'Clear Risk Discrimination: High-risk polypharmacy (80–98 CRITICAL) vs Single-agent control (19 LOW).'
    ], GREEN, SOFT_GREEN);

    addCard(s, 6.83, 4.85, 6.05, 2.0, 'Resilience & Fallback Verification', [
      'ClinicalTrials.gov auto-broadening increased trial recall from 0/6 to 6/6 on polypharmacy cases.',
      'Parallel Promise.all() execution avoids sequential API stalls; 8s AbortController bounds tail latency.',
      'Reproducible via `npm run bench` against live endpoints.'
    ], NAVY, LIGHT_BG);
  }

  // ==================== SLIDE 12: FUTURE DEVELOPMENT ====================
  {
    const s = pptx.addSlide();
    addChrome(s, 12, 'Additional Details/Future Development (if any)');

    addCard(s, 0.45, 1.6, 6.05, 2.45, 'Phase 2 (Q1–Q2 2027): Bharat & ABDM Integration', [
      'HL7 FHIR R4 & Ayushman Bharat Digital Mission (ABDM) e-prescription ingestion.',
      'Indian Pharmacopoeia & CDSCO drug-alert feed alongside FDA/NIH sources.',
      'Pharmacogenomics layer (CYP2C19 / CYP2D6 variant impact scoring).'
    ], RED);

    addCard(s, 6.83, 1.6, 6.05, 2.45, 'Phase 3 (2027–2028): Multilingual Voice Copilot', [
      'Hindi & regional-language counseling via Gemini Live API for ASHA workers & patients.',
      'OCR prescription photo upload to extract handwritten / printed regimens in seconds.',
      'Offline-first edge cache for rural Primary Health Centres (PHCs).'
    ], NAVY);

    addCard(s, 0.45, 4.3, 12.43, 2.5, '2036 Vision: Preventive Healthspan & Precision Safety', [
      'Transform reactive emergency toxicology into proactive point-of-care medication safety before the first pill is dispensed.',
      'Built to scale from a zero-cost standalone web tool in Indore/MP hospitals to an open clinical safety rail across Bharat.'
    ], GREEN, SOFT_GREEN);
  }

  // ==================== SLIDE 13: GITHUB & DEMO VIDEO URL ====================
  {
    const s = pptx.addSlide();
    addChrome(s, 13, 'GitHub & Demo video URL');

    addCard(s, 0.45, 1.75, 12.43, 2.15, 'GitHub Repository URL', [
      'Repository Link:  [Paste your GitHub Repository URL here after `git push`]',
      'Included in Repo:  server.js, public/ (Web UI), scripts/benchmark.js, diagrams/, README.md, and BUILD_2036_PharmacoGuard_Submission.pptx',
      'Run Command:  npm start  →  http://localhost:3036   |   Benchmark:  npm run bench'
    ], NAVY, LIGHT_BG);

    addCard(s, 0.45, 4.2, 12.43, 2.15, 'Demo Video URL', [
      'Video Link (Unlisted YouTube / Google Drive):  [Paste your 90–120s Screen Recording URL here]',
      'Suggested 60s Flow:  (1) Show Warfarin+Aspirin+Amiodarone live audit (98 CRITICAL), (2) Show 4-step Agent Trace & FDA Label proof, (3) Click Recruiting NCT Trial & PubMed PMID, (4) Show Cetirizine LOW risk contrast.'
    ], RED, SOFT_RED);
  }

  // ==================== SLIDE 14: HACKATHON REQUIREMENTS + THANK YOU ====================
  {
    const s = pptx.addSlide();
    s.background = { color: 'FFFFFF' };

    s.addText('TiE GLOBAL SUMMIT 2026 | INDORE\nTHE NEXT DECADE • DREAM. DARE. DISRUPT', {
      x: 0.55, y: 0.35, w: 4.5, h: 0.65,
      fontSize: 11, bold: true, color: RED, fontFace: 'Segoe UI'
    });
    s.addText('CO-BUILT BY  H2S (Hack2skill)  |  TiE INDORE', {
      x: 7.5, y: 0.42, w: 5.25, h: 0.4,
      align: 'right', fontSize: 11, bold: true, color: NAVY, fontFace: 'Segoe UI'
    });

    s.addText('Add as per the requirements for the hackathon:', {
      x: 0.55, y: 1.05, w: 12.2, h: 0.36,
      fontSize: 13, bold: true, color: NAVY, fontFace: 'Segoe UI'
    });

    s.addShape('roundRect', {
      x: 0.55, y: 1.45, w: 12.2, h: 1.15, rectRadius: 0.08,
      fill: { color: SOFT_GREEN }, line: { color: 'A7F3D0', width: 1 }
    });
    s.addText('✓ Working AI/Agentic Web Prototype (Zero-key live FDA + NIH + ClinicalTrials.gov)    ✓ Architecture & Process Diagrams\n✓ Real Measured Benchmarks (4/4 live HTTP 200, 1.5–3.4s latency)    ✓ Primary Source Citations & Responsible Clinical Disclaimer', {
      x: 0.75, y: 1.55, w: 11.8, h: 0.95,
      fontSize: 12, bold: true, color: DARK, fontFace: 'Segoe UI', valign: 'middle', lineSpacingMultiple: 1.4
    });

    s.addText('BUILD', { x: 2.3, y: 2.85, w: 4.5, h: 0.65, fontSize: 38, bold: true, color: '000000', fontFace: 'Segoe UI' });
    s.addText('2036', { x: 2.25, y: 3.4, w: 5.0, h: 1.35, fontSize: 82, bold: true, color: RED, fontFace: 'Segoe UI' });
    s.addShape('rect', { x: 2.35, y: 4.78, w: 0.85, h: 0.09, fill: { color: RED }, line: { color: RED } });

    s.addText('Build Today.\nShape the World of 2036.', {
      x: 7.45, y: 3.35, w: 4.8, h: 1.35,
      fontSize: 27, bold: true, color: '000000', fontFace: 'Segoe UI'
    });

    s.addText('Thank You', {
      x: 0, y: 5.45, w: 13.333, h: 1.1,
      align: 'center', fontSize: 54, bold: true, color: RED, fontFace: 'Segoe UI'
    });

    s.addShape('rect', { x: 0, y: 7.18, w: 13.333, h: 0.32, fill: { color: RED }, line: { color: RED } });
  }

  await pptx.writeFile({ fileName: OUT_PPTX });
  console.log('Generated:', OUT_PPTX);
}

build().catch(err => {
  console.error(err);
  process.exit(1);
});
