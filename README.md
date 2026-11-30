# PharmacoGuard 2036

**BUILD 2036 (11th TiE Global Summit 2026 Indore × Hack2skill)**  
**Domain:** Health, Longevity & Biotechnology (with Applied Agentic Intelligence)

PharmacoGuard 2036 is a zero-key, real-time web clinical decision-support and pharmacovigilance copilot that detects polypharmacy drug-drug risks across **4 live primary biomedical databases**:
1. **openFDA Drug Adverse Events (FAERS)** — real-world reaction counts and serious outcome ratios
2. **openFDA Drug Labeling API** — boxed warnings, contraindications, and cross-drug interaction clauses
3. **ClinicalTrials.gov API v2** — active recruiting Phase 2–4 trials
4. **NCBI PubMed E-utilities** — peer-reviewed literature citations

## Run Locally
```bash
npm start
# Open http://localhost:3036
```

## Run Benchmark Suite
```bash
npm run bench
```

## Data & License Notice
Uses public APIs from openFDA (https://open.fda.gov/apis/), ClinicalTrials.gov (https://clinicaltrials.gov/), and NCBI PubMed E-utilities. For research and clinical decision support only; not a substitute for licensed medical judgment.
