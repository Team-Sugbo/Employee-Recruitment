// model.js: the SINGLE source of truth for the simulator (variables, indicators, rules, interactions, sources).
// Read by engine.js (scoring), simulator.js (simulator UI) and model-page.js (How the Model Works + References).
// Plain data only: no functions live here, so the documentation pages can never drift from the logic.

const MODEL = {

  // ---------- Scale settings ----------
  baseline: 50,   // every indicator starts here before any rule is applied
  min: 0,         // scores are clamped to this floor
  max: 100,       // ...and this ceiling
  weightLabel: 'Hypothetical, set by group judgment from cited evidence',

  // How a final score is described on the dashboard (same bands for every indicator)
  bands: [
    { key: 'low',  min: 0,  max: 34,  label: 'Concern' },
    { key: 'mid',  min: 35, max: 64,  label: 'Mixed' },
    { key: 'high', min: 65, max: 100, label: 'Strong' }
  ],

  // How we chose the size of each delta (shown on model.html)
  weightScale: [
    { size: '±2 to ±3',   label: 'Minor',    meaning: 'Small or indirect effect, based mainly on group reasoning.' },
    { size: '±4 to ±6',   label: 'Moderate', meaning: 'Effect supported by evidence, but partial, indirect, or dependent on how the option is carried out.' },
    { size: '±8 to ±10',  label: 'Strong',   meaning: 'Effect described directly in a cited source for this kind of system.' },
    { size: '±12 to ±15', label: 'Major',    meaning: 'Documented real-world harm, a measured large difference, or a direct conflict with (or fulfilment of) a legal requirement.' }
  ],

  // Course concepts that rules are tagged with (ids are used inside rules)
  courseConcepts: {
    equity: 'Equity & Social Justice',
    governance: 'Technology Governance & Responsible Innovation',
    sustainability: 'Computing & Sustainability',
    privacy: 'Privacy & Data Rights',
    aiEthics: 'AI Ethics',
    acm: 'Professional Responsibility (ACM Code)'
  },

  // ---------- Decision variables V1–V7 ----------
  // Each option id is what rules, presets and the URL hash refer to. short: the label used in the overview table.
  variables: [
    {
      id: 'V1', name: 'Training data',
      question: 'What does the screening tool learn its criteria from?',
      options: [
        { id: 'historical', short: 'Historical', label: 'Historical company hires', description: 'Learns from who the company hired in the past.' },
        { id: 'rebalanced', short: 'Rebalanced', label: 'Audited and rebalanced dataset', description: 'Past data is checked for bias and rebalanced across groups before training.' },
        { id: 'skills', short: 'Skills-based', label: 'Skills-based criteria with no historical outcomes', description: 'Uses a skills list written from a job analysis; nothing is learned from past hiring outcomes.' }
      ]
    },
    {
      id: 'V2', name: 'Applicant features used',
      question: 'Which applicant information does the tool look at?',
      options: [
        { id: 'cvOnly', short: 'CV only', label: 'CV job-relevant fields only', description: 'Skills, experience and qualifications that relate to the job.' },
        { id: 'proxies', short: 'CV + proxies', label: 'CV + proxy fields (address, school, employment gaps)', description: 'Adds fields that can stand in for protected traits such as race, class, sex or disability.' },
        { id: 'videoSocial', short: 'CV + video/social', label: 'CV + video interview and social media analysis', description: 'Adds automated analysis of recorded video interviews and public social media.' }
      ]
    },
    {
      id: 'V3', name: 'Human oversight',
      question: 'Does a person check the tool’s rejections?',
      options: [
        { id: 'noReview', short: 'None', label: 'None (fully automated rejection)', description: 'The tool rejects applicants with no human involvement.' },
        { id: 'borderline', short: 'Borderline', label: 'Human reviews borderline cases', description: 'A recruiter checks applicants who score close to the cut-off.' },
        { id: 'allRejections', short: 'Every rejection', label: 'Human reviews every rejection', description: 'A recruiter confirms every rejection before it is sent.' }
      ]
    },
    {
      id: 'V4', name: 'Bias audit',
      question: 'Is the tool checked for unequal outcomes across groups?',
      options: [
        { id: 'noAudit', short: 'None', label: 'None', description: 'Selection rates by group are never measured.' },
        { id: 'internal', short: 'Internal', label: 'Internal annual audit', description: 'The company’s own staff check selection rates once a year.' },
        { id: 'independent', short: 'Independent', label: 'Independent quarterly audit with published results', description: 'An outside auditor checks every three months and the summary is made public.' }
      ]
    },
    {
      id: 'V5', name: 'Transparency to applicants',
      question: 'What are applicants told about the AI screening?',
      options: [
        { id: 'noNotice', short: 'None', label: 'None', description: 'Applicants are not told that AI is used.' },
        { id: 'notice', short: 'Notice', label: 'Notice that AI is used', description: 'Applicants are told before applying that an automated tool screens applications.' },
        { id: 'fullRights', short: 'Notice + appeal', label: 'Notice + explanation + right to appeal', description: 'Applicants are told, can get the main reasons for their result, and can ask for a human to reconsider.' }
      ]
    },
    {
      id: 'V6', name: 'Model type and hosting',
      question: 'What kind of system does the screening, and where does it run?',
      options: [
        { id: 'cloudLLM', short: 'Cloud LLM', label: 'Large cloud LLM', description: 'A large general-purpose language model run by an outside cloud provider.' },
        { id: 'localModel', short: 'Local model', label: 'Small locally hosted model', description: 'A small model built for this one task, run on the company’s own servers.' },
        { id: 'keywordFilter', short: 'Keywords', label: 'Simple keyword-rule filter', description: 'Fixed rules that look for required words and qualifications in the CV.' }
      ]
    },
    {
      id: 'V7', name: 'Data retention',
      question: 'How long is applicant data kept?',
      options: [
        { id: 'indefinite', short: 'Forever', label: 'Indefinite', description: 'Applicant data is kept with no end date.' },
        { id: 'sixMonths', short: '6 months', label: '6 months', description: 'Data is deleted six months after the hiring decision.' },
        { id: 'deleteAfter', short: 'Delete after', label: 'Delete after the hiring decision', description: 'Data is deleted as soon as the hiring decision is made.' }
      ]
    }
  ],

  // ---------- Consequence indicators I1–I7 ----------
  // Every indicator is 0–100 and HIGHER IS ALWAYS BETTER for that indicator.
  // stakeholder: who is mainly affected when this indicator moves (used for "Who gains / Who loses").
  // value: the ethical value this indicator stands for (used for "Values traded off").
  // short: a short name for chart labels.
  indicators: [
    {
      id: 'I1', short: 'Equity', name: 'Equity', courseArea: 'equity', value: 'fairness',
      measures: 'Fairness of shortlists across groups (sex, race/ethnicity, age, disability, class).',
      higherMeans: 'Higher = shortlists are more likely to pass an adverse-impact check, where each group’s selection rate is at least four-fifths (80%) of the most-selected group’s rate.',
      stakeholder: 'Marginalized applicant groups',
      interpret: {
        low: 'Adverse impact is likely: some groups’ selection rates would probably fall below four-fifths of the top group’s.',
        mid: 'Uncertain: disparities may exist and would need to be measured.',
        high: 'Shortlists are likely to pass a four-fifths check, though passing it does not prove fairness.'
      }
    },
    {
      id: 'I2', short: 'Accountability', name: 'Accountability & Contestability', courseArea: 'governance', value: 'accountability',
      measures: 'Whether decisions can be explained, reviewed by a person, audited and appealed.',
      higherMeans: 'Higher = each decision can be explained, checked and challenged.',
      stakeholder: 'Rejected applicants seeking recourse, and regulators',
      interpret: {
        low: 'Decisions are a black box: hard to explain, check or challenge.',
        mid: 'Some decisions can be explained or reviewed, but gaps remain.',
        high: 'Decisions can be explained, reviewed by a person and appealed.'
      }
    },
    {
      id: 'I3', short: 'Footprint', name: 'Environmental Footprint', courseArea: 'sustainability', value: 'sustainability',
      measures: 'Compute and energy used to screen 1,000 applicants.',
      higherMeans: 'Higher = greener (less energy per 1,000 applicants).',
      stakeholder: 'The public and the environment',
      interpret: {
        low: 'Energy-heavy: screening uses a lot of compute per 1,000 applicants.',
        mid: 'Moderate energy use.',
        high: 'Light footprint: little compute per 1,000 applicants.'
      }
    },
    {
      id: 'I4', short: 'Privacy', name: 'Applicant Privacy', courseArea: 'privacy', value: 'privacy',
      measures: 'The inverse of data-exposure risk: how much personal data is collected, shared and kept.',
      higherMeans: 'Higher = less personal data is exposed to misuse or breach.',
      stakeholder: 'All applicants, whose personal data is collected',
      interpret: {
        low: 'High exposure: a lot of sensitive data is collected, shared or kept.',
        mid: 'Some exposure: more data than strictly needed, or kept longer than needed.',
        high: 'Low exposure: only needed data, kept for a limited time.'
      }
    },
    {
      id: 'I5', short: 'Efficiency', name: 'Hiring Efficiency', courseArea: 'governance', value: 'efficiency',
      measures: 'Speed and cost of producing a shortlist.',
      higherMeans: 'Higher = faster and cheaper shortlisting.',
      stakeholder: 'HR teams and employers',
      interpret: {
        low: 'Slow and costly: much staff time per shortlist.',
        mid: 'Moderate time and cost.',
        high: 'Fast and cheap shortlisting.'
      }
    },
    {
      id: 'I6', short: 'Trust', name: 'Applicant Trust', courseArea: 'aiEthics', value: 'trust',
      measures: 'How legitimate and fair candidates perceive the process to be.',
      higherMeans: 'Higher = candidates are more likely to see the process as legitimate.',
      stakeholder: 'Applicants and the employer’s reputation',
      interpret: {
        low: 'Candidates are likely to see the process as unfair or invasive.',
        mid: 'Candidates have mixed views of the process.',
        high: 'Candidates are likely to see the process as legitimate.'
      }
    },
    {
      id: 'I7', short: 'Quality', name: 'Shortlist Quality', courseArea: 'aiEthics', value: 'accuracy',
      measures: 'The likelihood that strong candidates are not wrongly filtered out.',
      higherMeans: 'Higher = fewer strong candidates are wrongly rejected.',
      stakeholder: 'Employers and strong candidates',
      interpret: {
        low: 'Many strong candidates are likely to be wrongly filtered out.',
        mid: 'Some strong candidates may be wrongly filtered out.',
        high: 'Strong candidates are unlikely to be wrongly filtered out.'
      }
    }
  ],

  // ---------- Main-effect rules ----------
  // Format: IF <variable = option> THEN <indicator> changes by <delta> BECAUSE <reasoning>.
  // Ids: R<variable number>.<n>, so R3.2 is the 2nd rule for V3.
  // evidence: source ids (see "sources" below). An empty list means the rule is group reasoning only.
  rules: [

    // ===== V1 Training data =====

    // R1.1: historical hires → model learns past hiring bias → Equity −15
    {
      id: 'R1.1',
      if: { variable: 'V1', option: 'historical' },
      then: { indicator: 'I1', delta: -15 },
      because: 'A model trained on past hires treats whoever was hired before as the pattern of success. Amazon’s experimental tool, trained on 10 years of résumés that came mostly from men, learned to penalize résumés containing the word “women’s”.',
      evidence: ['dastin2018', 'bogen2018'],
      weightRationale: 'Major (−15): a documented real-world case shows exactly this harm.',
      courseConcepts: ['equity', 'aiEthics'],
      assumption: 'The organization’s past hiring was not balanced across groups.',
      hypothetical: true
    },

    // R1.2: historical hires → data already exists → Efficiency +8
    {
      id: 'R1.2',
      if: { variable: 'V1', option: 'historical' },
      then: { indicator: 'I5', delta: 8 },
      because: 'Past hiring records already exist, so no new data has to be collected, audited or cleaned before the tool is used.',
      evidence: [],
      weightRationale: 'Strong (+8): skipping data preparation is the main saving of this option.',
      courseConcepts: ['governance'],
      assumption: 'Past records are complete and in a usable format.',
      hypothetical: true
    },

    // R1.3: historical hires → copies past mistakes → Quality −5
    {
      id: 'R1.3',
      if: { variable: 'V1', option: 'historical' },
      then: { indicator: 'I7', delta: -5 },
      because: 'Copying past choices also copies past mistakes: strong candidates who do not resemble earlier hires get screened out. Predictions based on past hiring decisions can “reproduce patterns of inequity”.',
      evidence: ['bogen2018', 'raghavan2020'],
      weightRationale: 'Moderate (−5): the quality loss is indirect and depends on how narrow past hiring was.',
      courseConcepts: ['aiEthics'],
      assumption: 'Past hiring decisions are an imperfect measure of who performs well.',
      hypothetical: true
    },

    // R1.4: rebalanced data → learned bias reduced → Equity +8
    {
      id: 'R1.4',
      if: { variable: 'V1', option: 'rebalanced' },
      then: { indicator: 'I1', delta: 8 },
      because: 'Examining training data for possible biases and correcting them (as the EU AI Act requires for high-risk systems, Art. 10(2)(f)–(g)) reduces learned bias. It does not remove it: hiding sensitive factors “will not prevent” models from reflecting bias through other features.',
      evidence: ['euAIAct2024', 'bogen2018'],
      weightRationale: 'Strong (+8): required good practice, but set below skills-based criteria (+10) because bias can survive rebalancing.',
      courseConcepts: ['equity', 'governance'],
      assumption: 'The data audit is done competently and covers sex, race/ethnicity, age and disability.',
      hypothetical: true
    },

    // R1.5: rebalanced data → documented checks → Accountability +3
    {
      id: 'R1.5',
      if: { variable: 'V1', option: 'rebalanced' },
      then: { indicator: 'I2', delta: 3 },
      because: 'Documented data checks leave a record that auditors and regulators can review.',
      evidence: ['euAIAct2024'],
      weightRationale: 'Minor (+3): a paper trail helps, but does not by itself make decisions explainable.',
      courseConcepts: ['governance'],
      assumption: 'The data checks are written down and kept.',
      hypothetical: true
    },

    // R1.6: rebalanced data → analyst time → Efficiency −4
    {
      id: 'R1.6',
      if: { variable: 'V1', option: 'rebalanced' },
      then: { indicator: 'I5', delta: -4 },
      because: 'Auditing and rebalancing data takes analyst time before the tool can be used.',
      evidence: [],
      weightRationale: 'Moderate (−4): a one-time cost per model update.',
      courseConcepts: ['governance'],
      assumption: 'The model is retrained, and the data re-checked, about once a year.',
      hypothetical: true
    },

    // R1.7: rebalanced data → keeps outcome data while correcting skew → Quality +2
    {
      id: 'R1.7',
      if: { variable: 'V1', option: 'rebalanced' },
      then: { indicator: 'I7', delta: 2 },
      because: 'Real outcome data is kept (useful for predicting performance) while the skew is corrected, so fewer strong candidates from under-represented groups are lost.',
      evidence: [],
      weightRationale: 'Minor (+2): a small expected gain; not measured in our sources.',
      courseConcepts: ['aiEthics'],
      assumption: 'Past outcomes contain some real information about job performance.',
      hypothetical: true
    },

    // R1.8: skills criteria → no learning from biased outcomes → Equity +10
    {
      id: 'R1.8',
      if: { variable: 'V1', option: 'skills' },
      then: { indicator: 'I1', delta: 10 },
      because: 'Criteria written from a job analysis do not learn from biased past outcomes, which removes the channel that caused the bias in the Amazon case.',
      evidence: ['dastin2018', 'bogen2018'],
      weightRationale: 'Strong (+10): removes the documented bias channel, but criteria can still be biased by whoever writes them.',
      courseConcepts: ['equity', 'aiEthics'],
      assumption: 'Criteria are reviewed for requirements that are not really needed for the job (e.g., unnecessary degree requirements).',
      hypothetical: true
    },

    // R1.9: skills criteria → explicit and explainable → Accountability +5
    {
      id: 'R1.9',
      if: { variable: 'V1', option: 'skills' },
      then: { indicator: 'I2', delta: 5 },
      because: 'Explicit, human-written criteria can be explained to applicants, which supports the right to an explanation of the main elements of a decision (EU AI Act Art. 86).',
      evidence: ['euAIAct2024'],
      weightRationale: 'Moderate (+5): makes explanation easier, but does not add review or appeal.',
      courseConcepts: ['governance'],
      assumption: 'The criteria are written down and shared with reviewers.',
      hypothetical: true
    },

    // R1.10: skills criteria → job analysis needed → Efficiency −2
    {
      id: 'R1.10',
      if: { variable: 'V1', option: 'skills' },
      then: { indicator: 'I5', delta: -2 },
      because: 'A job analysis is needed to define the skills for each role.',
      evidence: [],
      weightRationale: 'Minor (−2): a small one-time cost per role.',
      courseConcepts: ['governance'],
      assumption: 'Roles do not change so often that criteria must be rewritten constantly.',
      hypothetical: true
    },

    // R1.11: skills criteria → never validated against outcomes → Quality −4
    {
      id: 'R1.11',
      if: { variable: 'V1', option: 'skills' },
      then: { indicator: 'I7', delta: -4 },
      because: 'Without outcome data the criteria are never checked against actual job performance, so some strong candidates may be missed. Raghavan et al. stress that validity has to be shown, not assumed.',
      evidence: ['raghavan2020'],
      weightRationale: 'Moderate (−4): an untested set of criteria may miss some strong candidates.',
      courseConcepts: ['aiEthics'],
      assumption: 'No later study validates the skills list.',
      hypothetical: true
    },

    // ===== V2 Applicant features used =====

    // R2.1: CV fields only → fewer proxies → Equity +4
    {
      id: 'R2.1',
      if: { variable: 'V2', option: 'cvOnly' },
      then: { indicator: 'I1', delta: 4 },
      because: 'Using only job-relevant fields gives proxies for protected traits fewer ways into the model.',
      evidence: ['bogen2018'],
      weightRationale: 'Moderate (+4): proxies can still hide inside CV text.',
      courseConcepts: ['equity'],
      assumption: 'The “job-relevant” fields are chosen carefully.',
      hypothetical: true
    },

    // R2.2: CV fields only → data minimization → Privacy +8
    {
      id: 'R2.2',
      if: { variable: 'V2', option: 'cvOnly' },
      then: { indicator: 'I4', delta: 8 },
      because: 'Collecting only what the job requires follows data minimization: the Philippine Data Privacy Act requires data that is “adequate and not excessive” (Sec. 11(d)), and the ACM Code asks that “only the minimum amount of personal information necessary” be collected (1.6).',
      evidence: ['phDPA2012', 'acm2018'],
      weightRationale: 'Strong (+8): directly applies a legal principle, but CVs still contain personal data.',
      courseConcepts: ['privacy', 'acm'],
      assumption: 'No extra data is collected outside the screening tool.',
      hypothetical: true
    },

    // R2.3: CV fields only → assessment visibly job-related → Trust +4
    {
      id: 'R2.3',
      if: { variable: 'V2', option: 'cvOnly' },
      then: { indicator: 'I6', delta: 4 },
      because: 'Applicants can see that what is assessed relates to the job.',
      evidence: [],
      weightRationale: 'Moderate (+4): group reasoning about perceived relevance.',
      courseConcepts: ['aiEthics'],
      assumption: 'Applicants know which fields are assessed.',
      hypothetical: true
    },

    // R2.4: proxy fields → stand-ins for protected traits → Equity −10
    {
      id: 'R2.4',
      if: { variable: 'V2', option: 'proxies' },
      then: { indicator: 'I1', delta: -10 },
      because: 'Address, school and employment gaps act as proxies. Bogen & Rieke report a case where distance from work strongly correlated with race, and note that even an applicant’s alma mater can reflect systemic bias.',
      evidence: ['bogen2018'],
      weightRationale: 'Strong (−10): the proxy mechanism is documented in a cited source.',
      courseConcepts: ['equity', 'aiEthics'],
      assumption: 'Employment gaps are more common among women (caregiving), persons with disabilities and people recovering from illness (group assumption, not measured here).',
      hypothetical: true
    },

    // R2.5: proxy fields → more and more sensitive data → Privacy −6
    {
      id: 'R2.5',
      if: { variable: 'V2', option: 'proxies' },
      then: { indicator: 'I4', delta: -6 },
      because: 'The tool collects more data than the job needs. Under the Philippine DPA, information about a person’s education is “sensitive personal information” (Sec. 3(l)), and the extra fields go against data minimization (Sec. 11(d)).',
      evidence: ['phDPA2012'],
      weightRationale: 'Moderate (−6): adds some sensitive data, but far less than video and social media analysis.',
      courseConcepts: ['privacy'],
      assumption: 'Address and gap data are stored with the application.',
      hypothetical: true
    },

    // R2.6: proxy fields → more signals to auto-sort → Efficiency +3
    {
      id: 'R2.6',
      if: { variable: 'V2', option: 'proxies' },
      then: { indicator: 'I5', delta: 3 },
      because: 'Extra fields give the tool more signals for ranking and auto-sorting large applicant pools.',
      evidence: [],
      weightRationale: 'Minor (+3): a small speed gain.',
      courseConcepts: ['governance'],
      assumption: 'Applicant pools are large enough that auto-sorting saves time.',
      hypothetical: true
    },

    // R2.7: proxy fields → judged on irrelevant traits → Trust −4
    {
      id: 'R2.7',
      if: { variable: 'V2', option: 'proxies' },
      then: { indicator: 'I6', delta: -4 },
      because: 'Applicants who learn they were judged on where they live or a gap in their career see the process as unfair.',
      evidence: [],
      weightRationale: 'Moderate (−4): group reasoning about perceived fairness.',
      courseConcepts: ['aiEthics'],
      assumption: 'Applicants find out which fields were used.',
      hypothetical: true
    },

    // R2.8: proxy fields → predict past hiring, not performance → Quality −3
    {
      id: 'R2.8',
      if: { variable: 'V2', option: 'proxies' },
      then: { indicator: 'I7', delta: -3 },
      because: 'Proxies predict who was hired before, not who will perform well, so some strong candidates are dropped.',
      evidence: ['bogen2018'],
      weightRationale: 'Minor (−3): the loss depends on how much weight the tool gives these fields.',
      courseConcepts: ['aiEthics'],
      assumption: 'The proxy fields carry little real information about job performance.',
      hypothetical: true
    },

    // R2.9: video/social analysis → unreliable across cultures and disabilities → Equity −8
    {
      id: 'R2.9',
      if: { variable: 'V2', option: 'videoSocial' },
      then: { indicator: 'I1', delta: -8 },
      because: 'Emotions may not be reliably inferred from facial expressions, “especially cross-culturally”, and concerns have been raised about affect recognition for people with disabilities (Raghavan et al., Sec. 4.2).',
      evidence: ['raghavan2020'],
      weightRationale: 'Strong (−8): the concern is described directly in a cited source.',
      courseConcepts: ['equity', 'aiEthics'],
      assumption: 'Applicants with disabilities, non-native accents or poor camera/internet access are scored lower.',
      hypothetical: true
    },

    // R2.10: video/social analysis → most sensitive data collected → Privacy −15
    {
      id: 'R2.10',
      if: { variable: 'V2', option: 'videoSocial' },
      then: { indicator: 'I4', delta: -15 },
      because: 'Video, voice and social media analysis collects far more, and more sensitive, data than a CV, including information that can reveal health, religion or political views, all “sensitive personal information” under the Philippine DPA (Sec. 3(l)).',
      evidence: ['phDPA2012', 'acm2018'],
      weightRationale: 'Major (−15): the largest increase in data exposure of any option.',
      courseConcepts: ['privacy', 'acm'],
      assumption: 'Video recordings and social media data are stored with the application.',
      hypothetical: true
    },

    // R2.11: video/social analysis → video needs much more compute than text → Footprint −10
    {
      id: 'R2.11',
      if: { variable: 'V2', option: 'videoSocial' },
      then: { indicator: 'I3', delta: -10 },
      because: 'Video files are far larger than text, so analysing them takes much more compute per applicant. Luccioni et al. measured large energy differences between AI task types, with image tasks among the most energy-hungry.',
      evidence: ['luccioni2024'],
      weightRationale: 'Strong (−10): group inference from measured task-type differences; video analysis itself was not measured in the source.',
      courseConcepts: ['sustainability'],
      assumption: 'Every applicant submits a video that is processed by a neural model.',
      hypothetical: true
    },

    // R2.12: video/social analysis → replaces first-round interviews → Efficiency +5
    {
      id: 'R2.12',
      if: { variable: 'V2', option: 'videoSocial' },
      then: { indicator: 'I5', delta: 5 },
      because: 'Automated video screening replaces first-round interviews, saving recruiter time at scale.',
      evidence: [],
      weightRationale: 'Moderate (+5): saves interview time but adds vendor cost.',
      courseConcepts: ['governance'],
      assumption: 'The video tool replaces a human first-round interview.',
      hypothetical: true
    },

    // R2.13: video/social analysis → feels invasive → Trust −10
    {
      id: 'R2.13',
      if: { variable: 'V2', option: 'videoSocial' },
      then: { indicator: 'I6', delta: -10 },
      because: 'Being filmed and having social media scanned by an algorithm feels invasive. Raghavan et al. note that Illinois already requires notice and consent before AI analysis of video interviews.',
      evidence: ['raghavan2020'],
      weightRationale: 'Strong (−10): a lawmaker has already treated this practice as needing special protection.',
      courseConcepts: ['aiEthics', 'privacy'],
      assumption: 'Applicants know, or later find out, that their video and social media are analysed.',
      hypothetical: true
    },

    // R2.14: video/social analysis → unvalidated signals add noise → Quality −3
    {
      id: 'R2.14',
      if: { variable: 'V2', option: 'videoSocial' },
      then: { indicator: 'I7', delta: -3 },
      because: 'Vendors “rarely release rigorous validation studies”, and “empirical correlation is no substitute for theoretical justification” (Raghavan et al.), so the extra signals may add noise rather than accuracy.',
      evidence: ['raghavan2020'],
      weightRationale: 'Minor (−3): the direction is supported, but the size is uncertain.',
      courseConcepts: ['aiEthics'],
      assumption: 'The vendor has not published a validation study.',
      hypothetical: true
    },

    // ===== V3 Human oversight =====

    // R3.1: no human review → biased rejections go uncaught → Equity −5
    {
      id: 'R3.1',
      if: { variable: 'V3', option: 'noReview' },
      then: { indicator: 'I1', delta: -5 },
      because: 'No one catches biased rejections before they reach applicants. Bogen & Rieke observe that hiring tools “often automate rejections”.',
      evidence: ['bogen2018'],
      weightRationale: 'Moderate (−5): oversight is one of several ways to catch bias.',
      courseConcepts: ['equity'],
      assumption: 'The tool makes at least some biased rejections.',
      hypothetical: true
    },

    // R3.2: no human review → sole automated decisions → Accountability −12
    {
      id: 'R3.2',
      if: { variable: 'V3', option: 'noReview' },
      then: { indicator: 'I2', delta: -12 },
      because: 'Rejections are made by the algorithm alone. The EU AI Act requires high-risk systems to be “effectively overseen by natural persons” (Art. 14), and the Philippine DPA gives applicants a right to information on automated processes that are the sole basis for decisions affecting them (Sec. 16(c)(6)).',
      evidence: ['euAIAct2024', 'phDPA2012', 'npc2022'],
      weightRationale: 'Major (−12): conflicts directly with a legal requirement for high-risk AI in the EU.',
      courseConcepts: ['governance'],
      assumption: 'The employer recruits in, or is shaped by norms from, jurisdictions with these rules.',
      hypothetical: true
    },

    // R3.3: no human review → no reviewer time → Efficiency +12
    {
      id: 'R3.3',
      if: { variable: 'V3', option: 'noReview' },
      then: { indicator: 'I5', delta: 12 },
      because: 'No reviewer time is needed, so shortlists are produced as fast and as cheaply as possible.',
      evidence: [],
      weightRationale: 'Major (+12): the largest single saving in the model, because most applicants are rejected.',
      courseConcepts: ['governance'],
      assumption: 'Most applicants for each role are rejected.',
      hypothetical: true
    },

    // R3.4: no human review → rejected by a machine → Trust −8
    {
      id: 'R3.4',
      if: { variable: 'V3', option: 'noReview' },
      then: { indicator: 'I6', delta: -8 },
      because: 'Applicants rejected by a machine with no human involvement see the process as less legitimate. The ACM Code says fair decision processes should “provide some avenue for redress of grievances” (1.4).',
      evidence: ['acm2018'],
      weightRationale: 'Strong (−8): no person is responsible for the outcome.',
      courseConcepts: ['aiEthics', 'acm'],
      assumption: 'Applicants learn that no human was involved.',
      hypothetical: true
    },

    // R3.5: no human review → false rejections never caught → Quality −6
    {
      id: 'R3.5',
      if: { variable: 'V3', option: 'noReview' },
      then: { indicator: 'I7', delta: -6 },
      because: 'Strong candidates who are wrongly rejected are never noticed.',
      evidence: ['bogen2018'],
      weightRationale: 'Moderate (−6): depends on how many errors the tool makes.',
      courseConcepts: ['aiEthics'],
      assumption: 'The tool makes some false rejections.',
      hypothetical: true
    },

    // R3.6: borderline review → some bias caught at the cut-off → Equity +3
    {
      id: 'R3.6',
      if: { variable: 'V3', option: 'borderline' },
      then: { indicator: 'I1', delta: 3 },
      because: 'People can catch some biased decisions close to the cut-off line.',
      evidence: ['euAIAct2024'],
      weightRationale: 'Minor (+3): only close cases are checked.',
      courseConcepts: ['equity'],
      assumption: 'Reviewers are trained to watch for automation bias (over-relying on the tool’s output).',
      hypothetical: true
    },

    // R3.7: borderline review → human can override close calls → Accountability +5
    {
      id: 'R3.7',
      if: { variable: 'V3', option: 'borderline' },
      then: { indicator: 'I2', delta: 5 },
      because: 'A person can “disregard, override or reverse the output” in close cases, as the EU AI Act requires to be possible (Art. 14(4)(d)).',
      evidence: ['euAIAct2024'],
      weightRationale: 'Moderate (+5): partial oversight covering only some decisions.',
      courseConcepts: ['governance'],
      assumption: 'Reviewers actually use their power to override.',
      hypothetical: true
    },

    // R3.8: borderline review → some reviewer time → Efficiency −4
    {
      id: 'R3.8',
      if: { variable: 'V3', option: 'borderline' },
      then: { indicator: 'I5', delta: -4 },
      because: 'Reviewing borderline cases takes some recruiter time.',
      evidence: [],
      weightRationale: 'Moderate (−4): a fraction of applicants need review.',
      courseConcepts: ['governance'],
      assumption: 'About one in ten applicants falls in the borderline band.',
      hypothetical: true
    },

    // R3.9: borderline review → close calls get a human look → Trust +3
    {
      id: 'R3.9',
      if: { variable: 'V3', option: 'borderline' },
      then: { indicator: 'I6', delta: 3 },
      because: 'Applicants know that a person looks at close calls.',
      evidence: [],
      weightRationale: 'Minor (+3): group reasoning.',
      courseConcepts: ['aiEthics'],
      assumption: 'Applicants are told that close calls are reviewed.',
      hypothetical: true
    },

    // R3.10: borderline review → near-miss strong candidates rescued → Quality +5
    {
      id: 'R3.10',
      if: { variable: 'V3', option: 'borderline' },
      then: { indicator: 'I7', delta: 5 },
      because: 'Strong candidates who score just below the cut-off can be rescued.',
      evidence: [],
      weightRationale: 'Moderate (+5): many tool errors happen near the cut-off.',
      courseConcepts: ['aiEthics'],
      assumption: 'Wrongly rejected strong candidates often score close to the cut-off.',
      hypothetical: true
    },

    // R3.11: review every rejection → biased patterns noticed → Equity +8
    {
      id: 'R3.11',
      if: { variable: 'V3', option: 'allRejections' },
      then: { indicator: 'I1', delta: 8 },
      because: 'Every rejection is checked by a person, so patterns of biased rejections can be noticed and reversed.',
      evidence: ['euAIAct2024', 'acm2018'],
      weightRationale: 'Strong (+8): set below an independent audit (+10) because reviewers can share the same biases as the tool.',
      courseConcepts: ['equity', 'acm'],
      assumption: 'Reviewers have enough time per case; otherwise automation bias (rubber-stamping, EU AI Act Art. 14(4)(b)) shrinks this benefit.',
      hypothetical: true
    },

    // R3.12: review every rejection → full human oversight → Accountability +12
    {
      id: 'R3.12',
      if: { variable: 'V3', option: 'allRejections' },
      then: { indicator: 'I2', delta: 12 },
      because: 'Every decision has a person who can explain it and stand behind it, the fullest form of the human oversight described in EU AI Act Art. 14.',
      evidence: ['euAIAct2024', 'acm2018'],
      weightRationale: 'Major (+12): fully meets a legal requirement for human oversight.',
      courseConcepts: ['governance', 'acm'],
      assumption: 'Reviewers can override the tool without pressure to agree with it.',
      hypothetical: true
    },

    // R3.13: review every rejection → most automation savings lost → Efficiency −15
    {
      id: 'R3.13',
      if: { variable: 'V3', option: 'allRejections' },
      then: { indicator: 'I5', delta: -15 },
      because: 'Most applicants are rejected, so reviewing every rejection removes most of the time saved by automating.',
      evidence: [],
      weightRationale: 'Major (−15): the largest single cost in the model.',
      courseConcepts: ['governance'],
      assumption: 'Most applicants for each role are rejected.',
      hypothetical: true
    },

    // R3.14: review every rejection → every applicant seen by a person → Trust +6
    {
      id: 'R3.14',
      if: { variable: 'V3', option: 'allRejections' },
      then: { indicator: 'I6', delta: 6 },
      because: 'Every applicant knows that a person saw their application before rejecting it.',
      evidence: [],
      weightRationale: 'Moderate (+6): group reasoning.',
      courseConcepts: ['aiEthics'],
      assumption: 'Applicants are told about the human review.',
      hypothetical: true
    },

    // R3.15: review every rejection → wrongly filtered candidates recovered → Quality +8
    {
      id: 'R3.15',
      if: { variable: 'V3', option: 'allRejections' },
      then: { indicator: 'I7', delta: 8 },
      because: 'Strong candidates that the tool wrongly filtered out can be recovered.',
      evidence: [],
      weightRationale: 'Strong (+8): every error has a chance to be caught.',
      courseConcepts: ['aiEthics'],
      assumption: 'Reviewers are good at recognizing strong candidates.',
      hypothetical: true
    },

    // ===== V4 Bias audit =====

    // R4.1: no audit → adverse impact goes unmeasured → Equity −6
    {
      id: 'R4.1',
      if: { variable: 'V4', option: 'noAudit' },
      then: { indicator: 'I1', delta: -6 },
      because: 'If selection rates are never measured by group, adverse impact (a group’s rate below four-fifths of the top group’s) goes unnoticed. Without active measures, “bias will arise in predictive hiring tools by default”.',
      evidence: ['eeoc2023', 'bogen2018'],
      weightRationale: 'Moderate (−6): X1 adds more when there is also historical training data.',
      courseConcepts: ['equity', 'governance'],
      assumption: 'No one else (for example a regulator) measures outcomes.',
      hypothetical: true
    },

    // R4.2: no audit → no evidence for regulators → Accountability −8
    {
      id: 'R4.2',
      if: { variable: 'V4', option: 'noAudit' },
      then: { indicator: 'I2', delta: -8 },
      because: 'With no audit there is no evidence for regulators. NYC Local Law 144 bans using an automated employment decision tool unless it has had a bias audit within the past year.',
      evidence: ['nycLL144'],
      weightRationale: 'Strong (−8): breaches a legal requirement in one jurisdiction.',
      courseConcepts: ['governance'],
      assumption: 'Audit requirements like NYC’s are a reasonable benchmark outside New York.',
      hypothetical: true
    },

    // R4.3: no audit → no audit cost → Efficiency +5
    {
      id: 'R4.3',
      if: { variable: 'V4', option: 'noAudit' },
      then: { indicator: 'I5', delta: 5 },
      because: 'No audit fees and no analyst time.',
      evidence: [],
      weightRationale: 'Moderate (+5): audits are a real but limited cost.',
      courseConcepts: ['governance'],
      assumption: 'An audit would otherwise be paid for by the employer.',
      hypothetical: true
    },

    // R4.4: internal annual audit → large disparities detected → Equity +4
    {
      id: 'R4.4',
      if: { variable: 'V4', option: 'internal' },
      then: { indicator: 'I1', delta: 4 },
      because: 'A yearly internal check of selection rates (for example using the four-fifths rule of thumb) can detect large disparities.',
      evidence: ['eeoc2023'],
      weightRationale: 'Moderate (+4): below an independent audit because internal staff may have conflicts of interest and checks are only yearly.',
      courseConcepts: ['equity', 'governance'],
      assumption: 'The internal team calculates impact ratios correctly.',
      hypothetical: true
    },

    // R4.5: internal annual audit → internal record, not independent → Accountability +4
    {
      id: 'R4.5',
      if: { variable: 'V4', option: 'internal' },
      then: { indicator: 'I2', delta: 4 },
      because: 'It creates an internal record, but it would not satisfy NYC Local Law 144: auditors who work for the employer that uses the tool are not independent.',
      evidence: ['nycLL144', 'dcwpFAQ2023'],
      weightRationale: 'Moderate (+4): some accountability, but results are neither independent nor public.',
      courseConcepts: ['governance'],
      assumption: 'Results are shared with management but not published.',
      hypothetical: true
    },

    // R4.6: internal annual audit → some analyst time → Efficiency −3
    {
      id: 'R4.6',
      if: { variable: 'V4', option: 'internal' },
      then: { indicator: 'I5', delta: -3 },
      because: 'It takes some analyst time once a year.',
      evidence: [],
      weightRationale: 'Minor (−3): a small yearly cost.',
      courseConcepts: ['governance'],
      assumption: 'In-house analysts are available.',
      hypothetical: true
    },

    // R4.7: independent quarterly audit → disparities caught quickly → Equity +10
    {
      id: 'R4.7',
      if: { variable: 'V4', option: 'independent' },
      then: { indicator: 'I1', delta: 10 },
      because: 'Frequent, independent calculation of selection rates and impact ratios by sex, race/ethnicity and intersectional groups catches disparities quickly.',
      evidence: ['nycLL144', 'dcwpFAQ2023', 'eeoc2023', 'raghavan2020'],
      weightRationale: 'Strong (+10): not Major because, as Raghavan et al. warn, “discrimination and the 4/5 rule should not be conflated”.',
      courseConcepts: ['equity', 'governance'],
      assumption: 'The employer acts on what the audit finds.',
      hypothetical: true
    },

    // R4.8: independent quarterly audit → public, independent results → Accountability +12
    {
      id: 'R4.8',
      if: { variable: 'V4', option: 'independent' },
      then: { indicator: 'I2', delta: 12 },
      because: 'This goes beyond NYC Local Law 144 (a yearly independent audit with a public summary). Published results let outsiders hold the employer to account, and Bogen & Rieke recommend that tools “allow independent auditing”.',
      evidence: ['nycLL144', 'bogen2018'],
      weightRationale: 'Major (+12): meets and goes beyond a direct legal requirement.',
      courseConcepts: ['governance'],
      assumption: 'The published summary is clear enough for the public to read.',
      hypothetical: true
    },

    // R4.9: independent quarterly audit → external auditor four times a year → Efficiency −6
    {
      id: 'R4.9',
      if: { variable: 'V4', option: 'independent' },
      then: { indicator: 'I5', delta: -6 },
      because: 'Paying an external auditor four times a year costs money and staff time.',
      evidence: [],
      weightRationale: 'Moderate (−6): a recurring cost, but smaller than reviewing every rejection.',
      courseConcepts: ['governance'],
      assumption: 'Audit fees are paid by the employer.',
      hypothetical: true
    },

    // R4.10: independent quarterly audit → public evidence of bias checks → Trust +6
    {
      id: 'R4.10',
      if: { variable: 'V4', option: 'independent' },
      then: { indicator: 'I6', delta: 6 },
      because: 'Published audit results show applicants that the employer is checking for bias.',
      evidence: ['nycLL144'],
      weightRationale: 'Moderate (+6): only applicants who look at the results are reassured.',
      courseConcepts: ['aiEthics'],
      assumption: 'Applicants can find the published summary.',
      hypothetical: true
    },

    // ===== V5 Transparency to applicants =====

    // R5.1: no notice → can't contest what you don't know about → Accountability −10
    {
      id: 'R5.1',
      if: { variable: 'V5', option: 'noNotice' },
      then: { indicator: 'I2', delta: -10 },
      because: 'Applicants cannot contest a decision they do not know was automated. The Philippine DPA gives a right to be informed (Sec. 16(a)); NYC Local Law 144 requires notice 10 business days before the tool is used; the EU AI Act requires deployers to inform people affected by high-risk AI decisions (Art. 26).',
      evidence: ['phDPA2012', 'nycLL144', 'euAIAct2024'],
      weightRationale: 'Strong (−10): breaches notice rules in all three jurisdictions; not Major because a person may still review the case.',
      courseConcepts: ['governance', 'privacy'],
      assumption: 'Applicants would act on the information if they had it.',
      hypothetical: true
    },

    // R5.2: no notice → no notices to write → Efficiency +2
    {
      id: 'R5.2',
      if: { variable: 'V5', option: 'noNotice' },
      then: { indicator: 'I5', delta: 2 },
      because: 'There are no notices or explanations to write.',
      evidence: [],
      weightRationale: 'Minor (+2): a notice is cheap, so the saving is small.',
      courseConcepts: ['governance'],
      assumption: 'None.',
      hypothetical: true
    },

    // R5.3: no notice → hidden AI use damages trust → Trust −10
    {
      id: 'R5.3',
      if: { variable: 'V5', option: 'noNotice' },
      then: { indicator: 'I6', delta: -10 },
      because: 'Hidden AI use, once discovered, damages trust in the employer. The ACM Code asks computing professionals to be honest and transparent (1.3).',
      evidence: ['acm2018'],
      weightRationale: 'Strong (−10): hidden practices tend to cause strong reactions once they are revealed.',
      courseConcepts: ['aiEthics', 'acm'],
      assumption: 'AI use eventually becomes known (for example through news reports or former staff).',
      hypothetical: true
    },

    // R5.4: notice → applicants know AI is used → Accountability +3
    {
      id: 'R5.4',
      if: { variable: 'V5', option: 'notice' },
      then: { indicator: 'I2', delta: 3 },
      because: 'Knowing that AI is used is the first step to asking questions. This meets the basic notice duty in NYC Local Law 144 and the Philippine DPA right to be informed.',
      evidence: ['nycLL144', 'phDPA2012'],
      weightRationale: 'Minor (+3): notice alone gives no explanation and no appeal.',
      courseConcepts: ['governance'],
      assumption: 'The notice is clear and shown before the applicant applies.',
      hypothetical: true
    },

    // R5.5: notice → being told up front feels honest → Trust +3
    {
      id: 'R5.5',
      if: { variable: 'V5', option: 'notice' },
      then: { indicator: 'I6', delta: 3 },
      because: 'Being told up front is seen as more honest (ACM Code 1.3).',
      evidence: ['acm2018'],
      weightRationale: 'Minor (+3): group reasoning.',
      courseConcepts: ['aiEthics', 'acm'],
      assumption: 'Applicants read the notice.',
      hypothetical: true
    },

    // R5.6: explanation + appeal → wrongly rejected can correct errors → Equity +4
    {
      id: 'R5.6',
      if: { variable: 'V5', option: 'fullRights' },
      then: { indicator: 'I1', delta: 4 },
      because: 'Appeals let wrongly rejected applicants, often from groups the tool handles poorly, correct errors. The ACM Code says fair processes should “provide some avenue for redress of grievances” (1.4).',
      evidence: ['acm2018'],
      weightRationale: 'Moderate (+4): only applicants who appeal benefit.',
      courseConcepts: ['equity', 'acm'],
      assumption: 'Applicants from marginalized groups are able to use the appeal process (time, language, confidence).',
      hypothetical: true
    },

    // R5.7: explanation + appeal → decisions explainable and contestable → Accountability +12
    {
      id: 'R5.7',
      if: { variable: 'V5', option: 'fullRights' },
      then: { indicator: 'I2', delta: 12 },
      because: 'This matches the EU AI Act right to “clear and meaningful explanations” of the AI’s role in a decision (Art. 86) and the Philippine DPA right to information on automated decisions (Sec. 16(c)(6)); the appeal makes each decision contestable.',
      evidence: ['euAIAct2024', 'phDPA2012', 'acm2018'],
      weightRationale: 'Major (+12): fully meets legal explanation rights and adds an appeal.',
      courseConcepts: ['governance', 'acm'],
      assumption: 'Explanations are meaningful, not boilerplate.',
      hypothetical: true
    },

    // R5.8: explanation + appeal → records kept to explain → Privacy −3 (transparency vs privacy)
    {
      id: 'R5.8',
      if: { variable: 'V5', option: 'fullRights' },
      then: { indicator: 'I4', delta: -3 },
      because: 'To explain decisions and handle appeals, the employer must keep a record of the features and scores behind each decision: more data held about every applicant.',
      evidence: [],
      weightRationale: 'Minor (−3): group reasoning about the records needed for explanations.',
      courseConcepts: ['privacy'],
      assumption: 'Decision records are kept until the appeal window closes.',
      hypothetical: true
    },

    // R5.9: explanation + appeal → staff time for explanations and appeals → Efficiency −5
    {
      id: 'R5.9',
      if: { variable: 'V5', option: 'fullRights' },
      then: { indicator: 'I5', delta: -5 },
      because: 'Writing explanations and handling appeals takes staff time.',
      evidence: [],
      weightRationale: 'Moderate (−5): depends on how many applicants appeal.',
      courseConcepts: ['governance'],
      assumption: 'A small share of rejected applicants appeal.',
      hypothetical: true
    },

    // R5.10: explanation + appeal → told why and can appeal → Trust +10
    {
      id: 'R5.10',
      if: { variable: 'V5', option: 'fullRights' },
      then: { indicator: 'I6', delta: 10 },
      because: 'Applicants who are told why and can appeal are more likely to see the process as legitimate.',
      evidence: [],
      weightRationale: 'Strong (+10): explanation and appeal are the strongest trust signals in this model.',
      courseConcepts: ['aiEthics'],
      assumption: 'Appeals are handled fairly and on time.',
      hypothetical: true
    },

    // R5.11: explanation + appeal → strong candidates recovered by appeal → Quality +3
    {
      id: 'R5.11',
      if: { variable: 'V5', option: 'fullRights' },
      then: { indicator: 'I7', delta: 3 },
      because: 'Successful appeals recover strong candidates the tool wrongly filtered out.',
      evidence: [],
      weightRationale: 'Minor (+3): only applicants who appeal are recovered.',
      courseConcepts: ['aiEthics'],
      assumption: 'Some appeals succeed.',
      hypothetical: true
    },

    // ===== V6 Model type and hosting =====

    // R6.1: large cloud LLM → opaque vendor model → Accountability −6
    {
      id: 'R6.1',
      if: { variable: 'V6', option: 'cloudLLM' },
      then: { indicator: 'I2', delta: -6 },
      because: 'A large general-purpose model is hard to explain, and its internals belong to the vendor. Raghavan et al. found vendors “not particularly forthcoming about their practices”.',
      evidence: ['raghavan2020'],
      weightRationale: 'Moderate (−6): explanations are harder, but human review and appeals can still exist.',
      courseConcepts: ['governance', 'aiEthics'],
      assumption: 'The vendor does not share model details with the employer.',
      hypothetical: true
    },

    // R6.2: large cloud LLM → multi-purpose generative model is energy-heavy → Footprint −15
    {
      id: 'R6.2',
      if: { variable: 'V6', option: 'cloudLLM' },
      then: { indicator: 'I3', delta: -15 },
      because: 'Measured per 1,000 inferences, multi-purpose generative models are “orders of magnitude more expensive” in energy than task-specific systems doing the same task (Luccioni et al.). Large models also carry a large training footprint (Strubell et al.).',
      evidence: ['luccioni2024', 'strubell2019'],
      weightRationale: 'Major (−15): a measured, orders-of-magnitude difference.',
      courseConcepts: ['sustainability'],
      assumption: 'Each CV is sent to the LLM at least once.',
      hypothetical: true
    },

    // R6.3: large cloud LLM → data sent to a third party → Privacy −8
    {
      id: 'R6.3',
      if: { variable: 'V6', option: 'cloudLLM' },
      then: { indicator: 'I4', delta: -8 },
      because: 'Applicant data is sent to a third-party cloud provider, possibly abroad. Under the Philippine DPA the employer stays accountable for data transferred to a third party for processing, “whether domestically or internationally” (Sec. 21).',
      evidence: ['phDPA2012'],
      weightRationale: 'Strong (−8): a direct increase in who holds applicant data.',
      courseConcepts: ['privacy'],
      assumption: 'The provider stores prompts or logs for some time.',
      hypothetical: true
    },

    // R6.4: large cloud LLM → no infrastructure, quick setup → Efficiency +6
    {
      id: 'R6.4',
      if: { variable: 'V6', option: 'cloudLLM' },
      then: { indicator: 'I5', delta: 6 },
      because: 'There is no in-house infrastructure to build; it is quick to set up and reads CVs in any format.',
      evidence: [],
      weightRationale: 'Moderate (+6): fast to deploy, but there are usage fees for each applicant.',
      courseConcepts: ['governance'],
      assumption: 'Per-applicant fees are lower than staff time saved.',
      hypothetical: true
    },

    // R6.5: large cloud LLM → handles synonyms and varied CVs → Quality +6
    {
      id: 'R6.5',
      if: { variable: 'V6', option: 'cloudLLM' },
      then: { indicator: 'I7', delta: 6 },
      because: 'It understands synonyms and varied CV formats, so fewer strong candidates are missed because of wording.',
      evidence: [],
      weightRationale: 'Moderate (+6): plausible, but our sources do not measure LLM screening accuracy.',
      courseConcepts: ['aiEthics'],
      assumption: 'LLM matching is more accurate than keyword matching (not measured in our sources).',
      hypothetical: true
    },

    // R6.6: small local model → organization controls the model → Accountability +3
    {
      id: 'R6.6',
      if: { variable: 'V6', option: 'localModel' },
      then: { indicator: 'I2', delta: 3 },
      because: 'The organization controls its own model and can inspect it.',
      evidence: [],
      weightRationale: 'Minor (+3): inspection is possible, but small neural models are still not fully explainable.',
      courseConcepts: ['governance'],
      assumption: 'In-house staff can inspect and document the model.',
      hypothetical: true
    },

    // R6.7: small local model → task-specific model uses far less energy → Footprint +6
    {
      id: 'R6.7',
      if: { variable: 'V6', option: 'localModel' },
      then: { indicator: 'I3', delta: 6 },
      because: 'Task-specific models use far less energy per inference than multi-purpose generative models (Luccioni et al.).',
      evidence: ['luccioni2024'],
      weightRationale: 'Moderate (+6): still a neural model, so not as light as keyword rules.',
      courseConcepts: ['sustainability'],
      assumption: 'The model is small and built only for CV screening.',
      hypothetical: true
    },

    // R6.8: small local model → data stays in-house → Privacy +6
    {
      id: 'R6.8',
      if: { variable: 'V6', option: 'localModel' },
      then: { indicator: 'I4', delta: 6 },
      because: 'Applicant data never leaves the organization’s systems, so no third-party transfer is needed (Philippine DPA Sec. 21).',
      evidence: ['phDPA2012'],
      weightRationale: 'Moderate (+6): removes third-party exposure; in-house security still matters.',
      courseConcepts: ['privacy'],
      assumption: 'The organization secures its own servers well.',
      hypothetical: true
    },

    // R6.9: small local model → in-house IT needed → Efficiency −2
    {
      id: 'R6.9',
      if: { variable: 'V6', option: 'localModel' },
      then: { indicator: 'I5', delta: -2 },
      because: 'In-house IT staff are needed to host and maintain the model.',
      evidence: [],
      weightRationale: 'Minor (−2): a small ongoing cost.',
      courseConcepts: ['governance'],
      assumption: 'The organization already has an IT team.',
      hypothetical: true
    },

    // R6.10: small local model → handles wording better than keywords → Quality +2
    {
      id: 'R6.10',
      if: { variable: 'V6', option: 'localModel' },
      then: { indicator: 'I7', delta: 2 },
      because: 'Trained for this task, it handles wording better than keyword rules, though less flexibly than a large model.',
      evidence: [],
      weightRationale: 'Minor (+2): group reasoning.',
      courseConcepts: ['aiEthics'],
      assumption: 'The model is trained on enough examples.',
      hypothetical: true
    },

    // R6.11: keyword filter → penalizes different phrasing → Equity −4
    {
      id: 'R6.11',
      if: { variable: 'V6', option: 'keywordFilter' },
      then: { indicator: 'I1', delta: -4 },
      because: 'Exact-match rules penalize applicants who describe their skills differently, such as non-native English speakers, career changers, or people whose CV formats are local or non-standard.',
      evidence: [],
      weightRationale: 'Moderate (−4): group reasoning; the effect depends on the keyword list.',
      courseConcepts: ['equity'],
      assumption: 'Applicants were not told which keywords count.',
      hypothetical: true
    },

    // R6.12: keyword filter → every rule visible → Accountability +8
    {
      id: 'R6.12',
      if: { variable: 'V6', option: 'keywordFilter' },
      then: { indicator: 'I2', delta: 8 },
      because: 'Every rule is visible, so any rejection can be explained exactly, which makes the EU AI Act right to an explanation (Art. 86) easy to meet.',
      evidence: ['euAIAct2024'],
      weightRationale: 'Strong (+8): the most explainable option.',
      courseConcepts: ['governance'],
      assumption: 'The rule list is documented.',
      hypothetical: true
    },

    // R6.13: keyword filter → negligible compute → Footprint +15
    {
      id: 'R6.13',
      if: { variable: 'V6', option: 'keywordFilter' },
      then: { indicator: 'I3', delta: 15 },
      because: 'Matching words in text needs no neural network at all, so it uses a tiny fraction of the energy of the AI models compared by Luccioni et al. and Strubell et al.',
      evidence: ['luccioni2024', 'strubell2019'],
      weightRationale: 'Major (+15): mirrors the cloud LLM penalty; keyword filters themselves were not measured in the sources (group inference).',
      courseConcepts: ['sustainability'],
      assumption: 'The filter runs on ordinary servers with no AI model.',
      hypothetical: true
    },

    // R6.14: keyword filter → text parsed locally only → Privacy +3
    {
      id: 'R6.14',
      if: { variable: 'V6', option: 'keywordFilter' },
      then: { indicator: 'I4', delta: 3 },
      because: 'It only reads the CV text on the organization’s own systems; no model is trained on applicant data.',
      evidence: [],
      weightRationale: 'Minor (+3): group reasoning.',
      courseConcepts: ['privacy'],
      assumption: 'The filter is run in-house.',
      hypothetical: true
    },

    // R6.15: keyword filter → cheapest and fastest → Efficiency +8
    {
      id: 'R6.15',
      if: { variable: 'V6', option: 'keywordFilter' },
      then: { indicator: 'I5', delta: 8 },
      because: 'It is the cheapest and fastest option to build and run.',
      evidence: [],
      weightRationale: 'Strong (+8): near-zero running cost.',
      courseConcepts: ['governance'],
      assumption: 'Recruiters maintain the keyword list themselves.',
      hypothetical: true
    },

    // R6.16: keyword filter → rigid matching misses strong candidates → Quality −12
    {
      id: 'R6.16',
      if: { variable: 'V6', option: 'keywordFilter' },
      then: { indicator: 'I7', delta: -12 },
      because: 'Rigid matching misses strong candidates whose CVs use different words or layouts. Screening tools decide that candidates do “not meet the minimum or desired qualifications” to move forward, so a missed keyword means a missed candidate.',
      evidence: ['bogen2018'],
      weightRationale: 'Major (−12): the main weakness of this option.',
      courseConcepts: ['aiEthics'],
      assumption: 'Keywords are matched exactly, with no synonyms.',
      hypothetical: true
    },

    // ===== V7 Data retention =====

    // R7.1: keep data indefinitely → breaks "only as long as necessary" → Privacy −12
    {
      id: 'R7.1',
      if: { variable: 'V7', option: 'indefinite' },
      then: { indicator: 'I4', delta: -12 },
      because: 'The Philippine DPA says personal data must be “retained only for as long as necessary” for its purpose (Sec. 11(e)); keeping it forever multiplies the risk of breach and misuse.',
      evidence: ['phDPA2012', 'acm2018'],
      weightRationale: 'Major (−12): directly conflicts with a legal principle.',
      courseConcepts: ['privacy', 'acm'],
      assumption: 'No legal duty requires keeping the data longer.',
      hypothetical: true
    },

    // R7.2: keep data indefinitely → permanent talent pool → Efficiency +4
    {
      id: 'R7.2',
      if: { variable: 'V7', option: 'indefinite' },
      then: { indicator: 'I5', delta: 4 },
      because: 'A permanent talent pool lets recruiters contact past applicants again without new sourcing.',
      evidence: [],
      weightRationale: 'Moderate (+4): useful only when similar roles open again.',
      courseConcepts: ['governance'],
      assumption: 'Similar roles open regularly.',
      hypothetical: true
    },

    // R7.3: keep data indefinitely → applicants dislike permanent storage → Trust −5
    {
      id: 'R7.3',
      if: { variable: 'V7', option: 'indefinite' },
      then: { indicator: 'I6', delta: -5 },
      because: 'Applicants dislike their data being kept with no end date.',
      evidence: [],
      weightRationale: 'Moderate (−5): group reasoning.',
      courseConcepts: ['aiEthics'],
      assumption: 'Applicants are aware of the retention policy.',
      hypothetical: true
    },

    // R7.4: six months → records available for appeals and audits → Accountability +3
    {
      id: 'R7.4',
      if: { variable: 'V7', option: 'sixMonths' },
      then: { indicator: 'I2', delta: 3 },
      because: 'Records are kept long enough for appeals and audits. The EU AI Act asks deployers to keep the system’s automatically generated logs for at least six months (Art. 26).',
      evidence: ['euAIAct2024'],
      weightRationale: 'Minor (+3): supports, but does not create, accountability.',
      courseConcepts: ['governance'],
      assumption: 'Six months covers the appeal window and at least one audit cycle.',
      hypothetical: true
    },

    // R7.5: six months → defined limited retention → Privacy +4
    {
      id: 'R7.5',
      if: { variable: 'V7', option: 'sixMonths' },
      then: { indicator: 'I4', delta: 4 },
      because: 'A defined, limited retention period follows Philippine DPA Sec. 11(e) and the ACM Code’s call to respect privacy (1.6).',
      evidence: ['phDPA2012', 'acm2018'],
      weightRationale: 'Moderate (+4): data is still held for six months.',
      courseConcepts: ['privacy', 'acm'],
      assumption: 'Data is actually deleted on schedule.',
      hypothetical: true
    },

    // R7.6: delete after decision → no evidence for appeals or audits → Accountability −6
    {
      id: 'R7.6',
      if: { variable: 'V7', option: 'deleteAfter' },
      then: { indicator: 'I2', delta: -6 },
      because: 'Once the data is deleted, rejected applicants cannot appeal with evidence and auditors lack historical data to compute impact ratios. NYC bias audits are based on historical data from the employer’s own use of the tool.',
      evidence: ['dcwpFAQ2023'],
      weightRationale: 'Moderate (−6): appeals and audits become much harder, not impossible.',
      courseConcepts: ['governance'],
      assumption: 'No anonymized statistics are kept for audits.',
      hypothetical: true
    },

    // R7.7: delete after decision → lowest exposure → Privacy +10
    {
      id: 'R7.7',
      if: { variable: 'V7', option: 'deleteAfter' },
      then: { indicator: 'I4', delta: 10 },
      because: 'Data is gone as soon as its purpose is fulfilled, the lowest possible exposure (Philippine DPA Sec. 11(e)).',
      evidence: ['phDPA2012'],
      weightRationale: 'Strong (+10): the most protective retention option.',
      courseConcepts: ['privacy'],
      assumption: 'Backups are deleted too.',
      hypothetical: true
    },

    // R7.8: delete after decision → must re-apply for future roles → Efficiency −2
    {
      id: 'R7.8',
      if: { variable: 'V7', option: 'deleteAfter' },
      then: { indicator: 'I5', delta: -2 },
      because: 'Applicants must re-apply from scratch for future roles.',
      evidence: [],
      weightRationale: 'Minor (−2): a small sourcing cost.',
      courseConcepts: ['governance'],
      assumption: 'Some past applicants would have been re-contacted.',
      hypothetical: true
    },

    // R7.9: delete after decision → prompt deletion appreciated → Trust +3
    {
      id: 'R7.9',
      if: { variable: 'V7', option: 'deleteAfter' },
      then: { indicator: 'I6', delta: 3 },
      because: 'Applicants appreciate prompt deletion of their data.',
      evidence: [],
      weightRationale: 'Minor (+3): group reasoning.',
      courseConcepts: ['aiEthics'],
      assumption: 'Applicants are told their data will be deleted.',
      hypothetical: true
    }
  ],

  // ---------- Interactions X1–X6 ----------
  // An interaction fires only when ALL its conditions match. Each condition lists the options that count.
  // Interactions are applied after all main-effect rules (engine.js STEP 3).
  interactions: [

    // X1: historical data + no audit → bias goes unnoticed → extra Equity penalty
    {
      id: 'X1',
      name: 'Historical data × No audit',
      if: [
        { variable: 'V1', options: ['historical'] },
        { variable: 'V4', options: ['noAudit'] }
      ],
      then: [
        { indicator: 'I1', delta: -8 }
      ],
      because: 'Bias learned from historical data stays invisible when no one measures outcomes. In the Amazon case the bias came to light only when the company’s own specialists examined what the tool was doing; with no audit at all, no one looks.',
      evidence: ['dastin2018', 'eeoc2023', 'bogen2018'],
      weightRationale: 'Strong (−8): the source of bias (R1.1) and the missing check (R4.1) make each other worse.',
      courseConcepts: ['equity', 'governance'],
      assumption: 'No other check (complaints, regulators) catches the bias quickly.',
      hypothetical: true
    },

    // X2: historical data + proxy fields → proxies rebuild protected traits → extra Equity penalty
    {
      id: 'X2',
      name: 'Historical data × Proxy fields',
      if: [
        { variable: 'V1', options: ['historical'] },
        { variable: 'V2', options: ['proxies'] }
      ],
      then: [
        { indicator: 'I1', delta: -8 }
      ],
      because: 'A model trained on biased outcomes uses proxies to rebuild the protected traits it was meant to ignore. Amazon’s tool penalized the word “women’s”, and Bogen & Rieke show that removing gender and race “will not prevent” bias when proxies remain.',
      evidence: ['dastin2018', 'bogen2018'],
      weightRationale: 'Strong (−8): proxy discrimination amplifies historical bias.',
      courseConcepts: ['equity', 'aiEthics'],
      assumption: 'Address, school and gaps correlate with protected traits in the applicant pool.',
      hypothetical: true
    },

    // X3: video/social analysis + no notice → covert collection of sensitive data → extra Privacy and Trust penalty
    {
      id: 'X3',
      name: 'Video/social analysis × No transparency',
      if: [
        { variable: 'V2', options: ['videoSocial'] },
        { variable: 'V5', options: ['noNotice'] }
      ],
      then: [
        { indicator: 'I4', delta: -6 },
        { indicator: 'I6', delta: -8 }
      ],
      because: 'Analysing video and social media without telling applicants removes their chance to consent or opt out. This conflicts with the Philippine DPA right to be informed (Sec. 16), NYC notice rules, and the Illinois notice-and-consent law for AI video interviews described by Raghavan et al.',
      evidence: ['phDPA2012', 'nycLL144', 'raghavan2020'],
      weightRationale: 'Moderate (−6) on Privacy and Strong (−8) on Trust: covert collection is worse than either choice alone.',
      courseConcepts: ['privacy', 'aiEthics'],
      assumption: 'The covert analysis is eventually discovered.',
      hypothetical: true
    },

    // X4: no human oversight + an audit → findings can't be acted on case by case → reduced audit bonus
    {
      id: 'X4',
      name: 'No human oversight × Audit',
      if: [
        { variable: 'V3', options: ['noReview'] },
        { variable: 'V4', options: ['internal', 'independent'] }
      ],
      then: [
        { indicator: 'I1', delta: -4 },
        { indicator: 'I2', delta: -5 }
      ],
      because: 'An audit can find bias, but with no human in the loop no one corrects individual rejections between audits. The EEOC treats a four-fifths shortfall as a sign the employer must examine further, and the EU AI Act expects people who can intervene (Art. 14).',
      evidence: ['eeoc2023', 'euAIAct2024'],
      weightRationale: 'Moderate (−4 / −5): shrinks, but does not cancel, the audit bonus (+4/+4 internal, +10/+12 independent).',
      courseConcepts: ['governance', 'equity'],
      assumption: 'Audit findings are acted on only at the next model update.',
      hypothetical: true
    },

    // X5: cloud LLM + video analysis → two energy-heavy factors multiply → extra Footprint penalty
    {
      id: 'X5',
      name: 'Large cloud LLM × Video analysis',
      if: [
        { variable: 'V6', options: ['cloudLLM'] },
        { variable: 'V2', options: ['videoSocial'] }
      ],
      then: [
        { indicator: 'I3', delta: -10 }
      ],
      because: 'Running a large multi-purpose model over video multiplies two energy-heavy factors: multi-purpose generative models and image-based tasks are both among the costliest per 1,000 inferences measured by Luccioni et al.',
      evidence: ['luccioni2024', 'strubell2019'],
      weightRationale: 'Strong (−10): the multiplier is modelled as an extra −10, which roughly doubles the video footprint penalty (R2.11).',
      courseConcepts: ['sustainability'],
      assumption: 'Video frames or transcripts are passed through the large model.',
      hypothetical: true
    },

    // X6: video/social analysis + indefinite retention → permanent store of sensitive data → extra Privacy penalty
    {
      id: 'X6',
      name: 'Video/social analysis × Indefinite retention',
      if: [
        { variable: 'V2', options: ['videoSocial'] },
        { variable: 'V7', options: ['indefinite'] }
      ],
      then: [
        { indicator: 'I4', delta: -8 }
      ],
      because: 'Keeping video recordings and social media profiles forever creates a permanent store of the most sensitive applicant data, the worst case for “retained only for as long as necessary” (Philippine DPA Sec. 11(e)).',
      evidence: ['phDPA2012', 'acm2018'],
      weightRationale: 'Strong (−8): breach of a permanent sensitive data store would harm every past applicant.',
      courseConcepts: ['privacy'],
      assumption: 'The stored data is not anonymized.',
      hypothetical: true
    }
  ],

  // ---------- Presets for the video demo ----------
  presets: [
    {
      id: 'costCutting',
      label: 'Cost-cutting automation',
      description: 'Automate as much as possible and spend as little as possible on safeguards.',
      decisions: { V1: 'historical', V2: 'videoSocial', V3: 'noReview', V4: 'noAudit', V5: 'noNotice', V6: 'cloudLLM', V7: 'indefinite' }
    },
    {
      id: 'complianceFirst',
      label: 'Compliance-first',
      description: 'Choose the strongest safeguard for every decision, whatever the cost.',
      decisions: { V1: 'rebalanced', V2: 'cvOnly', V3: 'allRejections', V4: 'independent', V5: 'fullRights', V6: 'localModel', V7: 'sixMonths' }
    },
    {
      id: 'balanced',
      label: 'Balanced',
      description: 'Keep the main safeguards but accept some trade-offs to stay affordable.',
      decisions: { V1: 'skills', V2: 'cvOnly', V3: 'borderline', V4: 'internal', V5: 'notice', V6: 'localModel', V7: 'sixMonths' }
    }
  ],

  // ---------- Model-wide assumptions (shown on model.html) ----------
  assumptions: [
    'The baseline of 50 stands for a generic AI screening deployment before any of the seven design choices is made. Every delta is relative to that baseline.',
    'The organization is a mid-to-large employer that receives hundreds or thousands of applications per role, so most applicants are rejected.',
    'Each option is carried out competently (audits are done properly, reviewers are trained). Poorly carried-out safeguards would score lower.',
    'Effects add up in a straight line, except for the six interactions. Real effects may be non-linear or depend on context.',
    'All seven indicators are treated as equally important, and the model deliberately gives no single overall “ethics score”: deciding how to weigh fairness against efficiency is itself the ethical choice the simulator asks users to make.',
    'Laws from the Philippines, the EU and the US (New York City, EEOC) are used as evidence of what societies expect, not as a legal compliance check for any one country.',
    'For the keyword filter, V1 is read as the source the keyword list was taken from (for example, words common in past hires’ CVs).'
  ],

  // ---------- Model-wide limitations (shown on model.html) ----------
  limitations: [
    'Not empirically calibrated: every weight is hypothetical, set by group judgment from cited evidence. No number comes directly from a source. Scores show direction and rough size, not predictions.',
    'The Equity score is a conceptual score framed around the four-fifths rule. It does not calculate real selection rates or impact ratios, and the four-fifths rule is itself only a rule of thumb; Raghavan et al. warn that discrimination and the 4/5 rule “should not be conflated”.',
    'Perspectives the model may miss: applicants in the Global South (limited internet, local CV formats, English-language bias), persons with disabilities (video analysis, timed tasks, inaccessible portals), informal workers whose experience has no formal records, older workers, LGBTQ+ applicants, Indigenous peoples, and workers’ representatives or unions.',
    'Only seven decisions are modelled. Job-ad targeting, later interview stages, vendor contracts, model drift over time and applicants gaming the system (for example keyword stuffing) are left out.',
    'The model is a snapshot. It ignores feedback loops: biased hires become next year’s training data, which the EU AI Act flags when “data outputs influence inputs for future operations” (Art. 10(2)(f)).',
    'The Environmental Footprint indicator ignores the vendor’s training emissions, hardware manufacturing, data-centre location, grid mix and water use.',
    'Applicant Trust is based on group reasoning, not survey data, and perceptions differ between cultures and groups.',
    'Laws change: the EEOC removed its 2023 AI guidance from its website in January 2025, and the EU’s 2026 “Digital Omnibus on AI” moved the start date of high-risk obligations for employment AI to 2 December 2027 [VERIFY].'
  ],

  // ---------- Sources (APA 7) ----------
  // cite: short in-text form. apa: full reference (may contain <em> for italics).
  // verify: anything we could not confirm ourselves; shown as [VERIFY] on references.html.
  sources: [
    {
      id: 'dastin2018',
      cite: 'Dastin, 2018',
      apa: 'Dastin, J. (2018, October 10). Amazon scraps secret AI recruiting tool that showed bias against women. <em>Reuters</em>.',
      url: 'https://www.reuters.com/article/us-amazon-com-jobs-automation-insight-idUSKCN1MK08G',
      verify: 'Link taken from a syndicated copy of the article; reuters.com could not be opened by our automated check. Click it to confirm it resolves.'
    },
    {
      id: 'eeoc2023',
      cite: 'U.S. EEOC, 2023',
      apa: 'U.S. Equal Employment Opportunity Commission. (2023, May 18). <em>Select issues: Assessing adverse impact in software, algorithms, and artificial intelligence used in employment selection procedures under Title VII of the Civil Rights Act of 1964</em> [Technical assistance document].',
      url: 'https://www.eeoc.gov/laws/guidance/select-issues-assessing-adverse-impact-software-algorithms-and-artificial-intelligence-used',
      verify: 'Removed from eeoc.gov in January 2025 (the link now returns “not found”); use an archived copy if a working link is required. The end of the title (“…of the Civil Rights Act of 1964”) was not confirmed. Details used here (the four-fifths rule of thumb, employer responsibility for vendor tools) were confirmed through law-firm summaries.'
    },
    {
      id: 'nycLL144',
      cite: 'New York City Council, 2021',
      apa: 'New York City Council. (2021). <em>Local Law 144 of 2021: Automated employment decision tools</em> (N.Y.C. Administrative Code §§ 20-870 to 20-874). New York City Department of Consumer and Worker Protection.',
      url: 'https://www.nyc.gov/site/dca/about/automated-employment-decision-tools.page',
      verify: 'The Administrative Code section range (§§ 20-870 to 20-874) was not confirmed against the code text.'
    },
    {
      id: 'dcwpFAQ2023',
      cite: 'NYC DCWP, 2023',
      apa: 'New York City Department of Consumer and Worker Protection. (2023, June 29). <em>Automated employment decision tools: Frequently asked questions</em>.',
      url: 'https://www.nyc.gov/site/dca/businesses/faq-automated-employment-decision-tools.page',
      verify: 'The exact page title was not confirmed.'
    },
    {
      id: 'euAIAct2024',
      cite: 'Regulation (EU) 2024/1689',
      apa: 'Regulation (EU) 2024/1689 of the European Parliament and of the Council of 13 June 2024 laying down harmonised rules on artificial intelligence and amending Regulations (EC) No 300/2008, (EU) No 167/2013, (EU) No 168/2013, (EU) 2018/858, (EU) 2018/1139 and (EU) 2019/2144 and Directives 2014/90/EU, (EU) 2016/797 and (EU) 2020/1828 (Artificial Intelligence Act). (2024). <em>Official Journal of the European Union</em>, L, 2024/1689.',
      url: 'http://data.europa.eu/eli/reg/2024/1689/oj',
      verify: 'The wording of Art. 5(1)(f) and Art. 26 (logs kept for at least six months; informing affected persons) was checked only against a summary; confirm on EUR-Lex. The 2026 Digital Omnibus on AI moved Annex III high-risk obligations to 2 December 2027; the amending regulation’s number was not confirmed.'
    },
    {
      id: 'phDPA2012',
      cite: 'Data Privacy Act of 2012',
      apa: 'Data Privacy Act of 2012, Republic Act No. 10173 (2012) (Phil.).',
      url: 'https://www.officialgazette.gov.ph/2012/08/15/republic-act-no-10173/',
      verify: 'Sections 3(l), 11, 16 and 21 were checked against the LawPhil copy; the Official Gazette and NPC sites blocked our automated check, so confirm the link in a browser.'
    },
    {
      id: 'npc2022',
      cite: 'National Privacy Commission, 2022',
      apa: 'National Privacy Commission. (2022, December 5). <em>NPC Circular No. 2022-04: Registration of personal data processing system, notification regarding automated decision-making or profiling, designation of data protection officer, and the National Privacy Commission seal of registration</em>.',
      url: 'https://privacy.gov.ph/wp-content/uploads/2023/05/Circular-2022-04.pdf',
      verify: 'The PDF blocked our automated check. The date, effectivity (11 January 2023) and the duty to register and notify the NPC about automated decision-making were confirmed through secondary summaries; confirm the exact title wording.'
    },
    {
      id: 'raghavan2020',
      cite: 'Raghavan et al., 2020',
      apa: 'Raghavan, M., Barocas, S., Kleinberg, J., & Levy, K. (2020). Mitigating bias in algorithmic hiring: Evaluating claims and practices. In <em>Proceedings of the 2020 Conference on Fairness, Accountability, and Transparency (FAT* ’20)</em> (pp. 469–481). Association for Computing Machinery.',
      url: 'https://doi.org/10.1145/3351095.3372828',
      verify: 'The page range (469–481) was not confirmed; the DOI was confirmed through the arXiv record (arXiv:1906.09208). Quotes were checked against the arXiv version.'
    },
    {
      id: 'bogen2018',
      cite: 'Bogen & Rieke, 2018',
      apa: 'Bogen, M., & Rieke, A. (2018). <em>Help wanted: An examination of hiring algorithms, equity, and bias</em>. Upturn.',
      url: 'https://www.upturn.org/work/help-wanted/',
      verify: 'The Upturn web page lists the authors as “Aaron Rieke and Miranda Bogen”; check the order on the PDF cover.'
    },
    {
      id: 'strubell2019',
      cite: 'Strubell et al., 2019',
      apa: 'Strubell, E., Ganesh, A., & McCallum, A. (2019). Energy and policy considerations for deep learning in NLP. In <em>Proceedings of the 57th Annual Meeting of the Association for Computational Linguistics</em> (pp. 3645–3650). Association for Computational Linguistics.',
      url: 'https://doi.org/10.18653/v1/P19-1355',
      verify: ''
    },
    {
      id: 'luccioni2024',
      cite: 'Luccioni et al., 2024',
      apa: 'Luccioni, A. S., Jernite, Y., & Strubell, E. (2024). Power hungry processing: Watts driving the cost of AI deployment? In <em>Proceedings of the 2024 ACM Conference on Fairness, Accountability, and Transparency (FAccT ’24)</em> (pp. 85–99). Association for Computing Machinery.',
      url: 'https://doi.org/10.1145/3630106.3658542',
      verify: ''
    },
    {
      id: 'acm2018',
      cite: 'ACM, 2018',
      apa: 'Association for Computing Machinery. (2018). <em>ACM code of ethics and professional conduct</em>.',
      url: 'https://www.acm.org/code-of-ethics',
      verify: 'acm.org blocked our automated check; principles 1.1, 1.4 and 1.6 were checked through search excerpts of the official page. Confirm the wording of 1.3 and the rest of 1.6 on the official page.'
    }
  ]
};
