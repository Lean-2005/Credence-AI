// ---------------------------------------------------------------------------
// EDIT ME: Fill in your real team, guide and institution details here.
// This single file drives the /about and /team pages.
// ---------------------------------------------------------------------------

export const project = {
  name: 'Credence AI',
  tagline: 'Explainable Multilingual Multimodal News Credibility Analysis',
  institution: 'Shree L. R. Tiwari College of Engineering (SFIT), Mumbai', // EDIT
  department: 'Department of Computer Engineering', // EDIT
  academicYear: '2025–26', // EDIT
  degree: 'B.Eng Final Year Major Project', // EDIT
}

export const guide = {
  name: 'Prof. Your Guide Name', // EDIT
  title: 'Project Guide', // EDIT
  department: project.department,
  note: 'Guided the architectural design of the Credence Evidence Fusion Engine and evaluation methodology.', // EDIT
}

export const teamMembers = [
  {
    name: 'Tan', // EDIT - full name
    role: 'Team Lead · Fusion Engine & Backend',
    focus: 'CEFE algorithm design, Flask API, evidence retrieval pipeline',
    initials: 'T',
  },
  {
    name: 'Teammate 2', // EDIT
    role: 'Frontend & UX',
    focus: 'React interface, data visualization, interaction design',
    initials: 'T2',
  },
  {
    name: 'Teammate 3', // EDIT
    role: 'ML & Datasets',
    focus: 'Model evaluation, dataset curation and benchmarking',
    initials: 'T3',
  },
  {
    name: 'Teammate 4', // EDIT
    role: 'Research & Documentation',
    focus: 'Literature review, IEEE paper drafting, testing',
    initials: 'T4',
  },
]

export const contributions = [
  {
    title: 'Domain-Adaptive Evidence Fusion',
    description:
      'CEFE dynamically reweights seven credibility signals per content domain (medical, political, financial, entertainment, disaster) instead of using a single fixed formula for every article.',
  },
  {
    title: 'Trust Decay Function',
    description:
      'Older or less relevant evidence is discounted over time using an exponential recency factor combined with source reliability, rather than treating a five-year-old blog post the same as a same-day wire report.',
  },
  {
    title: 'Evidence Agreement Network',
    description:
      'Retrieved articles are compared pairwise for semantic consensus, producing an agreement percentage that reflects whether trusted outlets actually corroborate each other — not just the input claim.',
  },
  {
    title: 'Provenance & Temporal Consistency Scoring',
    description:
      'Identifies the earliest trusted source to confirm a claim and scores how quickly verification happened relative to first appearance online.',
  },
  {
    title: 'Trust-Adaptive Confidence Calibration',
    description:
      'Cross-validates the language model\u2019s raw confidence against the quality and quantity of external evidence, shrinking overconfident predictions when corroboration is thin.',
  },
  {
    title: 'Evidence-Grounded Explainability',
    description:
      'SHAP values are computed directly over the fusion function\u2019s seven inputs, so every credibility score ships with a transparent, mathematically grounded breakdown of what drove it.',
  },
]

export const datasets = [
  { name: 'LIAR', use: 'English claim/statement credibility benchmark' },
  { name: 'MMIFND', use: 'Multilingual multimodal misinformation (text + image)' },
  { name: 'FakeTT / FakeAVCeleb', use: 'Video/audio-adjacent multimodal misinformation' },
  { name: 'M3A', use: 'Multilingual, multimodal, multi-domain article corpus' },
  { name: 'FakeNewsNet', use: 'News content with social context' },
  { name: 'FactDrill', use: 'Fact-checked claim corpus' },
  { name: 'Twitter15 / Twitter16', use: 'Social-post rumor propagation benchmark' },
]

export const references = [
  { authors: 'Conneau et al.', title: 'Unsupervised Cross-lingual Representation Learning at Scale (XLM-R)', venue: 'ACL 2020' },
  { authors: 'NLLB Team', title: 'No Language Left Behind: Scaling Human-Centered Machine Translation', venue: 'Nature 2022' },
  { authors: 'Radford et al.', title: 'Learning Transferable Visual Models From Natural Language Supervision (CLIP)', venue: 'ICML 2021' },
  { authors: 'Li et al.', title: 'BLIP: Bootstrapping Language-Image Pre-training', venue: 'ICML 2022' },
  { authors: 'Luo et al.', title: 'NewsCLIPpings: Automatic Generation of Out-of-Context Multimodal Misinformation', venue: 'ACL Findings 2023' },
  { authors: 'Thorne et al.', title: 'FEVER: A Large-Scale Dataset for Fact Extraction and Verification', venue: 'NAACL 2018' },
  { authors: 'Nakamura et al.', title: 'Fakeddit: A New Multimodal Benchmark Dataset for Fine-Grained Fake News Detection', venue: 'LREC 2020' },
  { authors: 'Lundberg & Lee', title: 'A Unified Approach to Interpreting Model Predictions (SHAP)', venue: 'NeurIPS 2017' },
]
