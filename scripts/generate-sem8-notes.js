const { generateSemesterPdfs } = require('./pdf-note-builder');

const UNITS = [
  // ================= PROJ =================
  {
    subjectCode: 'PROJ',
    subjectName: 'Project Work',
    filename: '01-choosing-and-scoping-a-capstone-topic.pdf',
    unit: 'Guide 1: Topic Selection, Problem Statement, Feasibility, and Milestone Planning',
    title: 'Project Guide: Choosing and Scoping a Topic',
    syllabusNote: 'Practical study guide for Final-Year Capstone Project Work (non-exam course). Check official department templates and deadlines against your syllabus.',
    conceptsHeading: 'Key Guide Principles',
    examplesHeading: 'Worked Planning Scenarios',
    concepts: [
      {
        heading: '1. Evaluating Strong Capstone Topics',
        body: 'Pick a concrete, verifiable problem grounded in real domain pain points rather than vague buzzword demos. Confirm your 2-to-4-member team has access to required datasets, compute hardware, APIs, or sensors within the 14-to-16-week semester window.'
      },
      {
        heading: '2. Crafting a Crisp Problem Statement and Objectives',
        body: 'State the target user, current bottleneck, proposed technical intervention, and 3-to-4 measurable objectives (such as target query latency, test accuracy benchmark, or working full-stack workflows) so your guide and evaluation panel can grade progress objectively.'
      },
      {
        heading: '3. Scope Control and Baseline First',
        body: 'Avoid over-scoping into ten half-built modules. Build an end-to-end minimal baseline skeleton in Weeks 3-4 before layering extra algorithms, dashboards, or optimizations incrementally.'
      },
      {
        heading: '4. Work Breakdown and Weekly Git Tracking',
        body: 'Assign explicit module owners, keep weekly advisor review logs, commit clean feature pull requests to Git with passing smoke tests, and reserve the final two weeks purely for integration testing, freezing demos, and documentation.'
      }
    ],
    examples: [
      {
        problem: 'Scenario 1: Narrowing overly broad idea "Build AI for healthcare" into a viable capstone.',
        steps: [
          'Step 1: Identify an accessible public benchmark (e.g., retinal or chest X-ray public dataset) and explicit workflow.',
          'Step 2: Scope problem: "Triage classifier flagging abnormal chest radiographs with Grad-CAM region heatmaps under 300ms inference, deployed with clinician review queue."'
        ]
      },
      {
        problem: 'Scenario 2: Recovering when a primary external dataset turns out proprietary or restricted in Week 4.',
        steps: [
          'Step 1: Trigger fallback checkpoint immediately in advisor review.',
          'Step 2: Pivot early to licensed open academic benchmarks or collected synthetic/instrumented local test logs instead of waiting until final month.'
        ]
      }
    ],
    summary: [
      'Check exact department team-size limits and synopsis approval dates before coding.',
      'Good project topics have public datasets, clear evaluation baselines, and realistic scope.',
      'Build a working baseline end-to-end early so grading milestones always have runnable software.',
      'Split frontend, backend, data pipeline, and test ownership explicitly across teammates.',
      'Track risks (GPU limits, API deprecation, data access) upfront with concrete fallback options.'
    ],
    questions: [
      '1. Draft a one-paragraph Problem Statement and three measurable success metrics for a candidate project idea.',
      '2. List five feasibility checks every capstone team should verify before finalizing a synopsis.',
      '3. Create a 12-week Gantt milestone plan splitting synopsis, baseline, implementation, evaluation, and thesis writing.',
      '4. How do you partition work cleanly in a 4-student software engineering team to minimize merge conflicts?',
      '5. Why should novel approaches always be benchmarked against a simple classical baseline first?'
    ]
  },
  {
    subjectCode: 'PROJ',
    subjectName: 'Project Work',
    filename: '02-literature-survey-and-architecture-design.pdf',
    unit: 'Guide 2: Literature Survey, Gap Analysis, System Design, and Evaluation Metrics',
    title: 'Project Guide: Literature Survey and Design',
    syllabusNote: 'Practical guide for comparative literature review, SRS/UML diagrams, and rigorous project evaluation. Check against your syllabus.',
    conceptsHeading: 'Key Guide Principles',
    examplesHeading: 'Worked Design Scenarios',
    concepts: [
      {
        heading: '1. Conducting a Focused Literature Survey',
        body: 'Search peer-reviewed journals and top conferences (IEEE, ACM, Springer, arXiv preprints cautiously) from the past 3-5 years. Summarize each paper systematically by Method, Dataset, Key Result Metric, and Specific Limitation relative to your problem.'
      },
      {
        heading: '2. Comparative Table and Research Gap Identification',
        body: 'Avoid listing isolated disconnected paper abstracts. Synthesize 8-15 related papers into one comparison matrix revealing concrete gaps (e.g., high inference memory, missing edge latency evaluation, lack of domain validation) that justify your design choices.'
      },
      {
        heading: '3. Architecture Diagrams and Module Interfaces',
        body: 'Document system flow cleanly with Data Flow / System Architecture block diagrams, DB ER schema, REST endpoints, and threat/constraint boundaries before diving into isolated scripts.'
      },
      {
        heading: '4. Honest Experimental Design and Ablations',
        body: 'Compare your proposed system against reproducible baselines on identical held-out test splits (never report training scores as test performance!). Run ablation studies toggling individual features to prove which change drives improvement.'
      }
    ],
    examples: [
      {
        problem: 'Scenario 1: Structure a comparative Literature Review table row cleanly.',
        steps: [
          'Step 1: Columns: [Citation + Year] | [Core Technique] | [Dataset / Environment] | [Reported Metric] | [Gap / Limitation].',
          'Step 2: End the chapter summarizing specifically which top 2 gaps your capstone addresses.'
        ]
      },
      {
        problem: 'Scenario 2: Design an ablation experiment for a caching + compression optimization project.',
        steps: [
          'Step 1: Measure Baseline (no cache, raw JSON). Measure (+Cache only). Measure (+Cache + Compression).',
          'Step 2: Record p50/p95 latency and bytes transferred for each configuration cleanly.'
        ]
      }
    ],
    summary: [
      'Read primary peer-reviewed papers rather than copying secondary blog summaries.',
      'Organize references in BibTeX/Zotero from Day 1 so citations never break before submission.',
      'Architecture diagrams should match the actual deployed modules, DB tables, and APIs cleanly.',
      'Report mean, variance, runtime, and failure modes honestly without cherry-picking best screenshots.',
      'Keep raw logs, random seeds, and requirement files pinned for reproducible demos.'
    ],
    questions: [
      '1. Why should a Literature Survey end with an explicit Comparison Table and Identified Research Gaps?',
      '2. Design a fair evaluation test suite distinguishing accuracy, latency, memory footprint, and edge failure cases.',
      '3. Explain what an Ablation Study proves cleanly in an empirical capstone report.',
      '4. Sketch high-level Architecture and ER Schema diagrams for an academic recommendation system.',
      '5. What citation metadata must be saved for software libraries, datasets, and journal articles?'
    ]
  },
  {
    subjectCode: 'PROJ',
    subjectName: 'Project Work',
    filename: '03-structuring-the-project-report-and-citations.pdf',
    unit: 'Guide 3: Thesis Report Chapters, Figures, Tables, and Ethical Attribution',
    title: 'Project Guide: Structuring the Report and Citations',
    syllabusNote: 'Practical guide covering standard B.E. capstone report structure and citation discipline. Check exact formatting margins and cover pages against your syllabus.',
    conceptsHeading: 'Key Guide Principles',
    examplesHeading: 'Worked Formatting Scenarios',
    concepts: [
      {
        heading: '1. Standard Capstone Report Anatomy',
        body: 'A complete final-year thesis usually flows: Cover & Certificate Pages -> Abstract (150-250 words summarizing problem, method, key quantitative outcome) -> Table of Contents -> Ch. 1 Introduction -> Ch. 2 Literature Survey -> Ch. 3 System Design & Methodology -> Ch. 4 Implementation & Testing -> Ch. 5 Results & Discussion -> Ch. 6 Conclusion & Future Work -> References & Appendices.'
      },
      {
        heading: '2. Writing Clear Technical Prose and Figures',
        body: 'Write in clear, concise active/technical prose without vague hype. Give EVERY figure a descriptive caption BELOW the frame and EVERY table a descriptive title ABOVE it; reference every figure/table explicitly in body paragraphs ("As shown in Fig. 3.2...").'
      },
      {
        heading: '3. Paraphrasing, Quoting, and Preventing Plagiarism',
        body: 'Plagiarism includes copying sentences verbatim without quotes/citations, lightly swapping synonyms while keeping original sentence structure ("patchwriting"), or borrowing third-party code/diagrams without attribution. Read the source, close it, synthesize ideas in your own original words, and cite the source cleanly.'
      },
      {
        heading: '4. Citation Consistency (IEEE Style Basics)',
        body: 'In IEEE style, cite references sequentially in square brackets [1], [2] and list matching bibliographic details (Authors, Title, Venue/Journal, Year, DOI/URL) cleanly without broken links or hallucinated citations.'
      }
    ],
    examples: [
      {
        problem: 'Scenario 1: Rewrite copied survey text cleanly to eliminate plagiarism while keeping full credit.',
        steps: [
          'Step 1: Original: "Graph neural networks aggregate neighbor embeddings iteratively across k message-passing hops to classify nodes."',
          'Step 2: Original paraphrase + citation: "In node classification pipelines, GNN architectures update each vertex vector across k layers by combining neighborhood features from adjacent links [4]."'
        ]
      },
      {
        problem: 'Scenario 2: Audit a draft thesis chapter before running institutional similarity check.',
        steps: [
          'Step 1: Verify every copied mathematical definition or rare exact phrasing sits cleanly in quotation marks with page/section credit, or is rewritten thoughtfully in original prose.',
          'Step 2: Confirm every figure sourced externally carries "(Adapted from [X])" in its caption and source code credits third-party MIT/Apache libraries.'
        ]
      }
    ],
    summary: [
      'Write the Abstract LAST so its quantitative results reflect your final verified benchmarks.',
      'Captions go BELOW Figures and ABOVE Tables in standard engineering formatting.',
      'Check against your university handbook for exact margins, font sizes, and binding guidelines.',
      'Always cite datasets, external architectures, diagrams, and borrowed utilities explicitly.',
      'Review similarity-check reports early rather than rushing hours before binding deadline.'
    ],
    questions: [
      '1. Outline the six core chapters of a final-year B.E. CSE project dissertation and each chapter purpose.',
      '2. Distinguish literal plagiarism, patchwriting, and self-plagiarism cleanly.',
      '3. Format one journal article, one conference paper, and one software documentation reference in IEEE citation style.',
      '4. What belongs in the Results & Discussion chapter vs Implementation chapter?',
      '5. Write a crisp 150-word model Abstract covering Motivation, Approach, Benchmark Result, and Conclusion.'
    ]
  },
  {
    subjectCode: 'PROJ',
    subjectName: 'Project Work',
    filename: '04-capstone-demo-presentation-and-academic-integrity.pdf',
    unit: 'Guide 4: Slide Deck Architecture, Live Demo Safety, Viva Q&A, and Plagiarism Rules',
    title: 'Project Guide: Presentation, Viva, and Integrity',
    syllabusNote: 'Practical guide for preparing final viva slides, reliable live demos, and ethical disclosure. Check against your syllabus.',
    conceptsHeading: 'Key Guide Principles',
    examplesHeading: 'Worked Presentation Scenarios',
    concepts: [
      {
        heading: '1. Designing a Concise 10-to-12-Slide Capstone Deck',
        body: 'Slides reinforce visual memory; they are NOT word-for-word paragraphs read aloud! Use crisp bullets (<= 6 words per bullet, >= 20pt text), clear architecture diagrams, and labeled charts: Title (1) -> Motivation & Gap (2) -> Objectives (1) -> Proposed Design (2) -> Implementation & Tests (2) -> Quantitative Results (2) -> Live Demo & Conclusion (1-2).'
      },
      {
        heading: '2. Bulletproofing the Live Project Demo',
        body: 'Conference/classroom Wi-Fi and cold servers break unpracticed demos. Pre-seed sample inputs cleanly, start servers beforehand, test projector resolution, and ALWAYS keep a verified recorded backup video walkthrough locally in case campus network drops mid-viva!'
      },
      {
        heading: '3. Handling Viva and Panel Questions Confidently',
        body: 'Prepare clear answers for "Why this algorithm over simpler alternatives?", "What failed or lagged during edge testing?", and "What was YOUR individual code contribution?". Never bluff unknown answers: state clearly what was tested vs what remains future work.'
      },
      {
        heading: '4. Data Fabrication and Code Plagiarism Rules',
        body: 'Never fabricate fake loss curves, doctored screenshots, inflated user counts, or synthetic evaluation ratings. Disclose open-source base frameworks honestly and highlight precisely which modules your team authored cleanly.'
      }
    ],
    examples: [
      {
        problem: 'Scenario 1: Divide a tight 12-minute panel presentation cleanly across 3 teammates.',
        steps: [
          'Step 1: Member A (3.5 min): Problem motivation, literature gap, objectives.',
          'Step 2: Member B (4 min): Architecture design, core algorithms/DB schema, implementation highlights.',
          'Step 3: Member C (4.5 min): Quantitative test metrics, ablation tradeoffs, crisp live demo, future scope.'
        ]
      },
      {
        problem: 'Scenario 2: Answer examiner question "Why did you choose SQLite/SQL here instead of a graph DB?"',
        steps: [
          'Step 1: Cite concrete relational join needs, zero separate server ops overhead, and transactional ACID guarantees.',
          'Step 2: Acknowledge cleanly when future scale (100k concurrent writes) would prompt migrating to managed Postgres.'
        ]
      }
    ],
    summary: [
      'Rehearse full transitions with a stopwatch twice before final evaluation day.',
      'Keep font sizes readable from the back row (>= 20pt body, clean high-contrast light slides).',
      'Always carry an offline MP4 screencast backup alongside runnable localhost build.',
      'Know every single line of code, SQL schema, and architectural choice inside your own repo.',
      'Present failures, limitations, and exact test numbers transparently.'
    ],
    questions: [
      '1. List the ideal slide budget and content sequence for a 10-minute engineering viva.',
      '2. Why is reading dense full sentences off crowded slides harmful during technical talks?',
      '3. Prepare a 5-point pre-viva checklist verifying demo reliability.',
      '4. How should a team respond honestly when an evaluator exposes a missing edge case during demo?',
      '5. Distinguish ethical reuse of open-source libraries (with attribution) from passing off cloned GitHub repos as original work.'
    ]
  },

  // ================= INTSEM =================
  {
    subjectCode: 'INTSEM',
    subjectName: 'Internship and Seminar',
    filename: '01-internship-preparation-and-worklogs.pdf',
    unit: 'Guide 1: Internship Onboarding, Daily Engineering Logs, Mentorship, and Confidentiality',
    title: 'Internship Guide: Onboarding, Worklogs, and Conduct',
    syllabusNote: 'Practical study guide for Internship and Technical Seminar requirements. Check exact diary forms and credit rules against your syllabus.',
    conceptsHeading: 'Key Guide Principles',
    examplesHeading: 'Worked Workplace Scenarios',
    concepts: [
      {
        heading: '1. Preparing for Technical Onboarding',
        body: 'In Week 1 of an internship, read team architecture docs, set up local dev/test environments cleanly, learn company Git PR conventions, ask targeted clarifying questions in writing after 20-30 minutes of sincere investigation, and deliver a small starter bug fix early.'
      },
      {
        heading: '2. Maintaining Clean Weekly Engineering Diaries',
        body: 'Most universities mandate signed weekly internship logs. Record concrete tasks accomplished (endpoints debugged, test suites extended, root causes isolated), blockers resolved, tools learned, and non-confidential takeaways without pasting proprietary company code.'
      },
      {
        heading: '3. Protecting Employer Confidentiality (NDA)',
        body: 'NEVER upload employer source code, database dumps, internal API keys, internal architectural hostnames, or customer PII to personal public GitHub repos or academic reports! Describe high-level architectural patterns and synthetic illustrative metrics cleanly instead.'
      },
      {
        heading: '4. Effective Mentor Feedback Loops',
        body: 'Bring proposed design alternatives ("I tried Option A and Option B; Option B passes constraints X/Y; does this match team direction?") rather than broad open requests.'
      }
    ],
    examples: [
      {
        problem: 'Scenario 1: Convert raw proprietary task notes into a safe public academic internship log entry.',
        steps: [
          'Step 1: Confidential raw note: "Fixed billing invoice bug on acme-prod-db table tx_992 for Client XYZ."',
          'Step 2: Safe academic diary log: "Diagnosed and fixed currency rounding edge case in backend invoice service using parameterized integration tests and idempotency checks."'
        ]
      },
      {
        problem: 'Scenario 2: Request advisor/manager review before submitting external internship report.',
        steps: [
          'Step 1: Share draft System Overview and Results chapters with industry mentor one week early.',
          'Step 2: Confirm zero confidential internal screenshots or proprietary trade secrets remain before university submission.'
        ]
      }
    ],
    summary: [
      'Confirm minimum required internship weeks, mentor evaluation forms, and submission deadlines with department coordinators.',
      'Document learnings weekly rather than reconstructing 8 weeks from memory right before submission.',
      'Respect NDAs strictly: summarize engineering architecture without leaking proprietary source or customer data.',
      'Write clean PR descriptions explaining WHY a fix works and how you tested it.',
      'Seek constructive mid-internship feedback early enough to grow noticeably before final review.'
    ],
    questions: [
      '1. Write a model Week 3 engineering diary entry summarizing a debugging or API task without violating NDA.',
      '2. List five technical habits that make engineering interns trustworthy code reviewers quickly.',
      '3. What items must NEVER leave a company workstation into personal drives or academic theses?',
      '4. How do you ask a senior mentor for help efficiently without sounding uninvested?',
      '5. Why do internship evaluators ask specifically about testing, debugging, and deployment workflows?'
    ]
  },
  {
    subjectCode: 'INTSEM',
    subjectName: 'Internship and Seminar',
    filename: '02-selecting-and-reading-seminar-papers.pdf',
    unit: 'Guide 2: Choosing a Seminar Topic, Reading Research Papers (3-Pass), and Synthesis',
    title: 'Seminar Guide: Choosing Topics and Reading Papers',
    syllabusNote: 'Practical guide for Technical Seminar paper selection and critical synthesis. Check against your syllabus.',
    conceptsHeading: 'Key Guide Principles',
    examplesHeading: 'Worked Reading Scenarios',
    concepts: [
      {
        heading: '1. Selecting a High-Impact Technical Seminar Topic',
        body: 'Pick a focused, current computing topic anchored by 1-to-3 peer-reviewed seminal or state-of-the-art papers (e.g., LoRA parameter-efficient tuning, Raft consensus optimizations, WebAssembly edge runtimes, or Post-Quantum KEM migration), narrow enough to explain deeply in 15 minutes.'
      },
      {
        heading: '2. Keshav Three-Pass Paper Reading Method',
        body: 'Pass 1 (10 min): Read title, abstract, section headings, conclusions, and skim figures to grasp Category, Context, Clarity, and Core Contributions. Pass 2 (1 hr): Read figures, algorithms, and proofs carefully while marking unknown citations (skip dense proofs initially). Pass 3 (several hrs): Mentally re-implement core assumptions and verify edge flaws.'
      },
      {
        heading: '3. Critical Technical Critique vs Cheerleading',
        body: 'Strong technical seminars evaluate BOTH strengths AND limitations: dataset biases, memory ceilings, scalability assumptions, security gaps, and compute costs relative to competing approaches.'
      },
      {
        heading: '4. Multi-Paper Synthesis',
        body: 'Comparing two contrasting papers tackling the same problem cleanly teaches evaluators you truly understand design tradeoffs rather than reciting one paper abstract.'
      }
    ],
    examples: [
      {
        problem: 'Scenario 1: Narrow broad seminar pitch "Large Language Models" into an actionable seminar topic.',
        steps: [
          'Step 1: Narrow down cleanly: "Speculative Decoding and KV-Cache Paging (PagedAttention) for Low-Latency LLM Inference".',
          'Step 2: Anchor with 2-3 primary systems papers and trace exact GPU memory fragmentation savings clearly.'
        ]
      },
      {
        problem: 'Scenario 2: Apply Pass 1 screening on a candidate paper before committing to seminar approval.',
        steps: [
          'Step 1: Verify clear reproducible experimental baselines and reputable peer-reviewed venue.',
          'Step 2: Ensure math/code prerequisites align cleanly with your background within preparation schedule.'
        ]
      }
    ],
    summary: [
      'Choose specific architectural or algorithmic mechanisms over broad encyclopedic topics.',
      'Use Keshav 3-pass method so dense proofs never trap you on initial screening.',
      'Translate mathematical notation into one concrete worked numerical walk-through for your audience.',
      'Highlight concrete limitations alongside improvements over baseline benchmarks.',
      'Cite primary authors accurately without attributing benchmarks to secondary blog posts.'
    ],
    questions: [
      '1. Summarize the three passes of Keshav "How to Read a Paper" framework.',
      '2. Propose three focused, peer-reviewed CSE seminar titles avoiding broad hype topics.',
      '3. What warning signs indicate a weak or non-reproducible candidate paper?',
      '4. How do you explain a 10-page systems paper visually using a single worked example?',
      '5. Why is discussing baseline comparisons essential inside a technical seminar?'
    ]
  },
  {
    subjectCode: 'INTSEM',
    subjectName: 'Internship and Seminar',
    filename: '03-writing-internship-and-seminar-reports.pdf',
    unit: 'Guide 3: Structuring Internship & Seminar Reports, Diagrams, and Attribution',
    title: 'Internship & Seminar Guide: Report Structure',
    syllabusNote: 'Practical writing guide for Internship and Seminar submissions. Verify cover page and advisor signature rules against your syllabus.',
    conceptsHeading: 'Key Guide Principles',
    examplesHeading: 'Worked Writing Scenarios',
    concepts: [
      {
        heading: '1. Internship Report Sections',
        body: 'Cover & Completion Certificate -> Executive Summary -> Ch. 1 Organization Profile & Domain -> Ch. 2 Problem Statement & Tech Stack -> Ch. 3 System Design & Tasks Executed -> Ch. 4 Verification, Outcomes & Metrics -> Ch. 5 Skills Gained & Reflection -> References.'
      },
      {
        heading: '2. Technical Seminar Report Sections',
        body: 'Abstract -> Ch. 1 Introduction & Motivation -> Ch. 2 Technical Background -> Ch. 3 Core Methodology / Architecture Deep-Dive -> Ch. 4 Comparative Performance Analysis -> Ch. 5 Limitations, Applications & Open Research Problems -> References.'
      },
      {
        heading: '3. Redrawing Conceptual Diagrams and Citing Sources',
        body: 'Rather than blurry low-DPI screenshots copied directly out of PDF papers, redraw clean crisp architectural diagrams in vector tools (draw.io/Excalidraw/SVG) with explicit caption credit ("Architecture adapted from [2]").'
      },
      {
        heading: '4. Ethical Reporting and Zero Plagiarism',
        body: 'Never paste Wikipedia definitions or conference paper abstracts directly as your own text. Write explanations completely in your own clear technical voice, quote sparingly if needed, and cite every borrowed figure, metric, or formulation.'
      }
    ],
    examples: [
      {
        problem: 'Scenario 1: Turn a generic reflection "I learned Python and teamwork" into strong technical internship reflection.',
        steps: [
          'Step 1: Tie tools to concrete engineering impact.',
          'Step 2: Write: "Writing unit tests with pytest and enforcing schema validation on API endpoints reduced staging bug cycles and clarified boundary-case handling under mentor PR reviews."'
        ]
      },
      {
        problem: 'Scenario 2: Properly credit an adapted system figure in a seminar report.',
        steps: [
          'Step 1: Redraw the pipeline cleanly preserving legibility and matching terminology across chapters.',
          'Step 2: Caption beneath image: "Fig 3.1: Two-stage request scheduler workflow (adapted from [3])."'
        ]
      }
    ],
    summary: [
      'Confirm page limits, margins, certificate attachments, and binding dates with department guides.',
      'Vector-redrawn diagrams look dramatically sharper than cropped screenshots and aid real comprehension.',
      'Summarize internship outcomes honestly using authorized non-confidential descriptions.',
      'Every claim, table, or benchmark pulled from external literature requires a bracketed citation.',
      'Proofread headings, equation numbering, and figure references completely before printing.'
    ],
    questions: [
      '1. Compare the core chapter structure of an Internship Report vs a Technical Seminar Report.',
      '2. Why is redrawing diagrams cleanly superior to pasting low-resolution paper screenshots?',
      '3. Rewrite three generic internship reflection statements into specific measurable engineering takeaways.',
      '4. How do you ensure similarity-check software shows near-zero unoriginal text in a survey/seminar report?',
      '5. List five formatting errors students commonly miss before final binding.'
    ]
  },
  {
    subjectCode: 'INTSEM',
    subjectName: 'Internship and Seminar',
    filename: '04-seminar-presentations-and-plagiarism-prevention.pdf',
    unit: 'Guide 4: Delivery Pacing, Visual Slides, Q&A Defense, and Academic Honesty',
    title: 'Seminar Guide: Presentation Skills and Plagiarism Control',
    syllabusNote: 'Practical presentation and academic integrity guide for final-year seminars and internships. Check against your syllabus.',
    conceptsHeading: 'Key Guide Principles',
    examplesHeading: 'Worked Delivery Scenarios',
    concepts: [
      {
        heading: '1. Structuring an Engaging Technical Talk',
        body: 'Hook listeners in Slide 2 with ONE concrete motivating failure or speedup number before drowning them in notation. Progress cleanly: Problem -> Why Existing Methods Struggle -> Core Idea (visual!) -> Tradeoffs & Benchmarks -> Key Takeaway.'
      },
      {
        heading: '2. Slide Clarity Rules (Visual > Wall of Text)',
        body: 'Keep <= 30-40 words per slide, avoid full paragraphs, highlight key curves/terms clearly, use high-contrast typography without cluttered backgrounds, and maintain consistent slide numbers so examiners can reference "Slide 7" easily during Q&A.'
      },
      {
        heading: '3. Pacing, Eye Contact, and Time Discipline',
        body: 'Speak deliberately at ~120-130 words/min (~1 minute per slide). Face the room rather than staring backward at the projector screen, pause briefly after showing complex diagrams so listeners absorb axes first, and trim backup slides safely if running short.'
      },
      {
        heading: '4. Upholding Plagiarism and Integrity Standards',
        body: 'Plagiarism on seminars includes presenting unattributed slides copied online, fabricating results, or failing to credit paper authors clearly on Slide 1. Transparently credit primary paper authors ("Based on Smith et al., NSDI 2023") right at the start.'
      }
    ],
    examples: [
      {
        problem: 'Scenario 1: Fix an overcrowded Slide 5 holding 140 words of dense paragraph text.',
        steps: [
          'Step 1: Extract a 3-box visual pipeline diagram plus three 5-word bullets highlighting bottleneck -> fix -> speedup.',
          'Step 2: Move verbal nuances cleanly into spoken speaker notes instead of projector clutter.'
        ]
      },
      {
        problem: 'Scenario 2: Defend seminar questions gracefully when a metric detail sits outside the chosen paper.',
        steps: [
          'Step 1: Acknowledge scope boundary directly: "The authors evaluated throughput on CPU clusters; GPU memory scaling was not tested in this paper."',
          'Step 2: Connect thoughtfully to how memory bandwidth would govern that scenario.'
        ]
      }
    ],
    summary: [
      'Always credit the original research authors prominently on your title or intro slide.',
      'Slide numbers enable smooth, fast examiner Q&A feedback.',
      'Explain chart X/Y axes and "up-is-better vs down-is-better" BEFORE interpreting result curves.',
      'Carry backup PDF + PPTX on USB and local storage in case projector fonts or animations misbehave.',
      'Synthesize ideas in original wording across both report and slides to keep zero uncredited copying.'
    ],
    questions: [
      '1. Why should a presenter verbally explain the X and Y axes of a plot before announcing takeaways?',
      '2. Convert a dense 120-word technical explanation into a clean 4-bullet slide outline plus one diagram.',
      '3. List four distinct behaviors that violate academic integrity during seminars or internships.',
      '4. Prepare answers for three tough evaluator questions common in seminar defenses.',
      '5. Why does including slide numbers and consistent PDF export prevent presentation day disasters?'
    ]
  },

  // ================= PE4 =================
  {
    subjectCode: 'PE4',
    subjectName: 'Professional Elective 4',
    filename: '01-mlops-and-model-deployment.pdf',
    unit: 'Unit 1: Elective Scope Note, Model Packaging, Serving Latency, Drift, and CI/CD for ML',
    title: 'Elective Foundations: MLOps and Model Serving',
    syllabusNote: 'NOTE: Elective content depends on your chosen department course (covers popular final-semester electives: MLOps, Quantum Computing, Robotics/ROS, and Edge AI). Check against your syllabus.',
    concepts: [
      {
        heading: '1. Elective Selection Scope Notice',
        body: 'Professional Elective 4 tracks vary across final-semester specializations (MLOps/Production AI, Quantum Computing, Autonomous Robotics, or TinyML/Edge AI). These four units provide self-contained study guides for those common 8th-semester offerings.'
      },
      {
        heading: '2. Bridging Notebooks to Production Serving',
        body: 'Trained models fail silently in production without reproducible environment pins, versioned model registries, feature store parity (identical transforms between offline pandas training and online fast serving!), and low-latency REST/gRPC endpoints (ONNX/TorchServe/vLLM).'
      },
      {
        heading: '3. Data Drift vs Concept Drift',
        body: 'Data (covariate) drift shifts incoming input distribution P(X) (e.g., new slang or winter sensor readings). Concept drift shifts the true relationship P(Y | X) (e.g., fraud patterns or customer pricing behavior evolving), requiring scheduled evaluation and retraining.'
      },
      {
        heading: '4. Canary Rollouts, Shadow Mode, and Fairness Audits',
        body: 'Shadow deployment runs a new model silently alongside production without affecting users, validating real latency/output logs safely before routing progressive canary traffic.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Trace Training-Serving Skew and how a shared Feature Store fixes it.',
        steps: [
          'Step 1: Offline team trains model using 7-day average computed cleanly in SQL, while production app accidentally sends raw single-day count.',
          'Step 2: Feature Store centralizes one versioned computation serving both batch training tables and online Redis lookups identically.'
        ]
      },
      {
        problem: 'Example 2: Monitor silent model degradation without instant ground-truth labels.',
        steps: [
          'Step 1: Track input feature distributions (PSI / KL divergence), prediction confidence histograms, and fallback error rates daily.',
          'Step 2: Trigger human labeling review or automated retrain alerts when drift metrics cross SLO thresholds.'
        ]
      }
    ],
    summary: [
      'Confirm your official Sem 8 Elective 4 syllabus title before studying specific units.',
      'Reproducibility requires versioning code, model weights, hyperparameters, AND training dataset snapshots.',
      'Shadow deploys prove real-world stability with zero user risk.',
      'Watch training-serving feature mismatch closely as a top silent ML bug.',
      'Dynamic batching boosts GPU inference throughput sharply under concurrent load.'
    ],
    questions: [
      '1. Distinguish Data Drift vs Concept Drift with concrete production examples.',
      '2. Explain why ONNX Runtime or TensorRT speeds up Python PyTorch inference latency.',
      '3. Contrast Shadow Deployment vs Canary A/B Release for model updates.',
      '4. How does a Feature Store prevent training-serving skew cleanly?',
      '5. List five items a production Model Card / Registry record should capture.'
    ]
  },
  {
    subjectCode: 'PE4',
    subjectName: 'Professional Elective 4',
    filename: '02-quantum-computing-qubits-and-gates.pdf',
    unit: 'Unit 2: Qubits, Superposition, Entanglement, Quantum Gates, and Grover/Shor Intuition',
    title: 'Elective Foundations: Quantum Computing Basics',
    syllabusNote: 'NOTE: Elective content depends on your chosen course. Covers linear-algebraic foundations of Qubits, Bell states, and core quantum algorithms. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Qubits, Bloch Sphere, and Measurement Collapse',
        body: 'While a classical bit is strictly 0 or 1, a qubit exists in normalized complex superposition |psi> = alpha|0> + beta|1> with |alpha|^2 + |beta|^2 = 1. Measuring in the computational basis collapses state probabilistically to |0> with prob |alpha|^2 or |1> with prob |beta|^2.'
      },
      {
        heading: '2. Reversible Unitary Gates (X, Z, H, CNOT)',
        body: 'Quantum logic evolves via unitary matrices U (satisfying U_dagger * U = I, hence strictly reversible!). Pauli-X flips |0> <-> |1>; Hadamard H creates equal superpositions H|0> = (|0>+|1>)/sqrt(2); CNOT flips target qubit iff control qubit is |1>.'
      },
      {
        heading: '3. Entanglement and Bell States (No-Cloning Theorem)',
        body: 'Applying H on qubit 0 followed by CNOT(0 -> 1) produces entangled Bell state (|00> + |11>) / sqrt(2): measuring one qubit instantly fixes its partner despite arbitrary separation (yet cannot transmit faster-than-light messages cleanly!). Arbitrary unknown quantum states CANNOT be copied (No-Cloning Theorem).'
      },
      {
        heading: '4. Algorithmic Speedups: Deutsch-Jozsa, Grover, and Shor',
        body: 'Quantum algorithms exploit destructive interference cancelling wrong paths while amplifying correct amplitudes. Grover searches N unstructured database items in O(sqrt(N)) queries; Shor factors integers exponentially faster than known classical algorithms via Quantum Fourier Transform (threatening legacy RSA).'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Trace circuit H on q0, then CNOT(q0 -> q1) starting from |00>.',
        steps: [
          'Step 1: (H tensor I)|00> = ((|0> + |1>)/sqrt(2)) |0> = (|00> + |10>) / sqrt(2).',
          'Step 2: Apply CNOT (flip second bit when first is 1): |00> stays |00>; |10> becomes |11>.',
          'Step 3: Output entangled Bell state Phi+ = (|00> + |11>) / sqrt(2) (measurement never produces 01 or 10!).'
        ]
      },
      {
        problem: 'Example 2: Compare classical vs Grover oracle queries to search an unsorted phonebook of 1,000,000 entries.',
        steps: [
          'Step 1: Classical average/worst scan takes ~500,000 to 1,000,000 checks.',
          'Step 2: Grover amplitude amplification requires ~sqrt(1,000,000) = ~1,000 oracle queries (quadratic speedup!).'
        ]
      }
    ],
    summary: [
      'Every non-measurement quantum circuit step is unitary and invertible.',
      'Quantum parallelism computes f(x) over superpositions at once, yet measurement reads ONE sample, requiring clever amplitude interference before measuring!',
      'Decoherence noise forces noisy NISQ qubits into short circuit depths until fault-tolerant quantum error correction scales.',
      'No-Cloning Theorem prevents backing up arbitrary unknown quantum memory, inspiring QKD tamper detection.',
      'Post-Quantum Cryptography runs purely on classical computers to defend against future Shor threats.'
    ],
    questions: [
      '1. Verify unitarity of the 2x2 Hadamard matrix H = (1/sqrt(2)) * [[1, 1], [1, -1]].',
      '2. Show algebraically why Bell state (|00> + |11>)/sqrt(2) cannot be factored as (a|0>+b|1>) tensor (c|0>+d|1>).',
      '3. Contrast QKD (BB84 key distribution) against classical PQC lattice cryptography.',
      '4. Explain geometrically how Grover Diffusion reflects amplitudes about the average.',
      '5. Why does Decoherence constrain practical qubit gate counts on current hardware?'
    ]
  },
  {
    subjectCode: 'PE4',
    subjectName: 'Professional Elective 4',
    filename: '03-robotics-kinematics-slam-and-ros.pdf',
    unit: 'Unit 3: Coordinate Frames, PID Control, Localization/SLAM, and ROS Pub/Sub Nodes',
    title: 'Elective Foundations: Autonomous Robotics and ROS',
    syllabusNote: 'NOTE: Elective content depends on your chosen course. Covers transforms, PID loops, Kalman/SLAM localization, and ROS middleware. Check against your syllabus.',
    concepts: [
      {
        heading: '1. SE(2)/SE(3) Coordinate Frames and Homogeneous Transforms',
        body: 'Mobile robots track poses cleanly across frames (map -> odom -> base_link -> lidar_link) using 4x4 homogeneous matrices combining 3D rotation R and translation t so sensor detections convert smoothly into world coordinates.'
      },
      {
        heading: '2. Feedback Control and PID Loops',
        body: 'Closed-loop controllers compute error e(t) = setpoint - measured and output u(t) = Kp*e + Ki*integral(e) + Kd*(de/dt). Proportional drives fast response; Integral eliminates steady-state offset drift; Derivative damps overshoot oscillations cleanly.'
      },
      {
        heading: '3. Localization, Kalman Filters, and SLAM',
        body: 'Wheel odometry drifts unboundedly on slippery floors. Sensor fusion (EKF / Particle Filters) merges noisy IMU/odom predictions with LiDAR/camera landmark updates. SLAM simultaneously maps unknown corridors while tracking robot pose via loop-closure matching.'
      },
      {
        heading: '4. ROS2 Middleware: Nodes, Topics, Services, and Actions',
        body: 'Robotic Operating System (ROS2) decouples driver/planner executables into Nodes communicating asynchronously over typed DDS Topics (pub/sub streams like /scan, /cmd_vel), synchronous Services (request/reply), and preemptible long-running Actions (navigate_to_pose).'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Compute single-step discrete PID output for Kp=2.0, Ki=0.5, Kd=0.1 given e_curr=3.0, e_prev=1.0, accum_err=4.0, dt=0.1s.',
        steps: [
          'Step 1: P = 2.0 * 3.0 = 6.0.',
          'Step 2: I = 0.5 * (4.0 + 3.0 * 0.1) = 0.5 * 4.3 = 2.15.',
          'Step 3: D = 0.1 * ((3.0 - 1.0) / 0.1) = 0.1 * 20 = 2.0. Output u = 6.0 + 2.15 + 2.0 = 10.15.'
        ]
      },
      {
        problem: 'Example 2: Choose ROS2 Topics vs Services vs Actions for LiDAR scan, Emergency Stop trigger, and Autonomous Docking.',
        steps: [
          'Step 1: Continuous 20 Hz LiDAR scans -> Topic (/scan streaming pub/sub).',
          'Step 2: Instantaneous config/mode toggle -> Service (quick request/response).',
          'Step 3: Multi-second docking with feedback progress and cancel ability -> Action.'
        ]
      }
    ],
    summary: [
      'Always anti-windup clamp Integral terms in PID controllers when actuators saturate.',
      'Static/dynamic TF2 transform trees keep every sensor link aligned consistently over time.',
      'Loop closure in SLAM detects revisited landmarks to snap accumulated drift back into global consistency.',
      'Global path planners (A*/Dijkstra) compute full trajectories; local planners (DWA/MPC) dodge sudden moving obstacles.',
      'Simulate navigation stacks in Gazebo/Isaac cleanly before risking physical robot actuators.'
    ],
    questions: [
      '1. Explain what happens to robot motion if Kp is huge without sufficient Kd derivative damping.',
      '2. Contrast Occupancy Grid mapping vs Feature/Landmark SLAM.',
      '3. Why is DDS QoS Best-Effort preferred over Reliable TCP for high-frequency camera feeds?',
      '4. Trace the Predict and Update steps of a Kalman Filter conceptually.',
      '5. How do Inverse Kinematics differ from Forward Kinematics for a 6-DOF robot arm?'
    ]
  },
  {
    subjectCode: 'PE4',
    subjectName: 'Professional Elective 4',
    filename: '04-edge-ai-quantization-and-tinyml.pdf',
    unit: 'Unit 4: Model Compression, INT8 Quantization, Pruning, Distillation, and Edge Runtimes',
    title: 'Elective Foundations: Edge AI and Model Compression',
    syllabusNote: 'NOTE: Elective content depends on your chosen course. Covers quantization, pruning, knowledge distillation, and TinyML deployment. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Why On-Device Edge AI Matters',
        body: 'Running neural networks locally on phones or microcontrollers eliminates cloud network round-trips (enabling real-time sub-20ms voice/ADAS triggers), keeps sensitive video/audio strictly private on-device, and works cleanly offline under tight SRAM/Flash budgets.'
      },
      {
        heading: '2. Weight Quantization (FP32 -> FP16 / INT8)',
        body: 'Standard FP32 weights occupy 4 bytes each. Affine INT8 quantization maps real range [r_min, r_max] linearly onto integers [-128..127] using scale S and zero-point Z: shrinks model size 4x and accelerates integer MAC units sharply. Quantization-Aware Training (QAT) simulates rounding during training when post-training quantization (PTQ) drops accuracy.'
      },
      {
        heading: '3. Pruning and Knowledge Distillation',
        body: 'Magnitude pruning removes near-zero weights; Structured pruning drops entire conv channels/attention heads to achieve true hardware speedup without sparse-matrix hardware penalties. Knowledge Distillation trains a compact fast Student model to imitate soft temperature-scaled probability outputs of a huge Teacher model.'
      },
      {
        heading: '4. Tensor Arenas and TFLite Micro Constraints',
        body: 'TinyML devices lacking OS virtual memory or malloc heaps pre-allocate ONE static contiguous Tensor Arena buffer at compile time, planning intermediate tensor lifetimes carefully so peak RAM fits inside ~64-256 KB SRAM!'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Compute memory savings converting a 12-million-parameter CNN from FP32 to INT8.',
        steps: [
          'Step 1: FP32 size = 12,000,000 * 4 bytes = 48.0 MB (plus activation buffers).',
          'Step 2: INT8 size = 12,000,000 * 1 byte = 12.0 MB (4x smaller flash footprint and lower DRAM bandwidth!).'
        ]
      },
      {
        problem: 'Example 2: Calculate INT8 scale S and quantized value for float weight w = 0.6 inside symmetric range [-1.0, +1.0] mapped to [-127, 127].',
        steps: [
          'Step 1: Scale S = 1.0 / 127 ~ 0.007874.',
          'Step 2: q = round(0.6 / S) = round(76.2) = 76; reconstructed float ~ 76 * 0.007874 = 0.5984 (tiny rounding error!).'
        ]
      }
    ],
    summary: [
      'Unstructured sparse 90% zero weights rarely speed up standard CPUs unless structured channels/blocks are pruned.',
      'Calibration data for static Post-Training INT8 Quantization must match real deployment inputs (never random noise).',
      'Depthwise separable MobileNet/EfficientNet architectures start edge-friendly before quantization.',
      'Knowledge Distillation soft targets carry rich inter-class similarity ("cat looks slightly like dog, never truck").',
      'Always profile actual peak Tensor Arena RAM and millijoules per inference on target silicon.'
    ],
    questions: [
      '1. Compare Post-Training Quantization (PTQ) vs Quantization-Aware Training (QAT) accuracy and setup cost.',
      '2. Why does structured channel pruning yield cleaner latency gains than random unstructured weight pruning?',
      '3. Explain temperature T > 1 inside Knowledge Distillation Softmax.',
      '4. What makes dynamic heap allocation dangerous on safety-critical microcontrollers running TinyML?',
      '5. How does KV-cache INT8/INT4 quantization allow 7B-class language models to fit inside consumer laptop RAM?'
    ]
  },

  // ================= ETHICS =================
  {
    subjectCode: 'ETHICS',
    subjectName: 'Ethics and Professional Practice',
    filename: '01-engineering-ethics-and-codes-of-conduct.pdf',
    unit: 'Unit 1: Ethical Frameworks, ACM/IEEE Codes, Professional Accountability, and Integrity',
    title: 'Computing Ethics and Professional Codes',
    syllabusNote: 'Covers utilitarian/deontological/virtue lenses, ACM/IEEE Code of Ethics, and conflicts of interest. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Why Technical Skill Alone Is Not Enough',
        body: 'Software shapes banking, medical triage, transit safety, and education. Professional engineers hold a duty of care to users and the public that supersedes convenience, blindly following flawed specs, or hiding defects behind "just following orders".'
      },
      {
        heading: '2. Three Ethical Reasoning Frameworks',
        body: 'Consequentialism (Utilitarianism) weighs net public harms vs benefits across stakeholders. Deontology focuses on universal duties, consent, and never treating people purely as means. Virtue Ethics asks what character traits (honesty, fairness, courage) a trustworthy engineer exemplifies.'
      },
      {
        heading: '3. ACM / IEEE-CS Software Engineering Code Principles',
        body: 'Core mandates prioritize Public Safety & Welfare FIRST, avoiding undisclosed conflicts of interest, reporting risks and test limitations honestly, respecting privacy and IP, and committing to lifelong technical competence.'
      },
      {
        heading: '4. Dark Patterns and Persuasive Design Ethics',
        body: 'Deceptive UI dark patterns (hidden unsubscribe flows, pre-checked data sharing, fake countdown urgency) trade user trust for short-term clicks; ethical UX respects clear informed user agency.'
      }
    ],
    examples: [
      {
        problem: 'Scenario 1: Manager pressures engineer to skip security regression testing to hit a Friday demo deadline.',
        steps: [
          'Step 1: Document exact unresolved vulnerability scope and affected user risks clearly in writing.',
          'Step 2: Propose bounded safe mitigation (e.g., isolate staging-only demo behind auth, never ship unverified auth/payment shortcuts publicly).'
        ]
      },
      {
        problem: 'Scenario 2: Evaluate an ad-tech "Confirmshaming" cancel dialog through ethical lenses.',
        steps: [
          'Step 1: Deontological check: manipulative guilt phrasing undermines voluntary user consent.',
          'Step 2: ACM Public Interest duty mandates transparent, symmetric Accept/Decline controls.'
        ]
      }
    ],
    summary: [
      'Public safety, health, and welfare rank above employer convenience or short-term deadlines.',
      'Disclose real or apparent conflicts of interest proactively to managers and clients.',
      'Only sign off on designs and test reports within your genuine verified technical competence.',
      'Ethical decision-making identifies ALL affected non-user bystanders as well as paying customers.',
      'Honest failure reporting builds safer engineering cultures than silent cover-ups.'
    ],
    questions: [
      '1. Apply Utilitarian vs Deontological analysis to collecting telemetry without explicit opt-in consent.',
      '2. Summarize five core duties from the ACM/IEEE Code of Ethics for computing professionals.',
      '3. Give three concrete examples of UX dark patterns and design respectful alternatives.',
      '4. What constitutes an undisclosed conflict of interest during vendor software procurement?',
      '5. Why does "I was only writing the backend module" fail as a moral defense for harmful systems?'
    ]
  },
  {
    subjectCode: 'ETHICS',
    subjectName: 'Ethics and Professional Practice',
    filename: '02-data-privacy-and-algorithmic-fairness.pdf',
    unit: 'Unit 2: Privacy by Design, GDPR/DPDP Principles, Algorithmic Bias, and Explainability',
    title: 'Data Privacy, Consent, and Algorithmic Fairness',
    syllabusNote: 'Covers data minimization, GDPR/India DPDP principles, proxy bias, and fairness metrics. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Privacy Principles: Purpose Limitation and Data Minimization',
        body: 'Collect strictly the minimal personal fields genuinely required for the stated service (why ask full home addresses or phone numbers on a study-notes reader?), state retention limits plainly, store secrets encrypted, and let users delete accounts/data cleanly.'
      },
      {
        heading: '2. Regulatory Frameworks: GDPR and India DPDP Act',
        body: 'Modern privacy laws mandate explicit, itemized, revocable Consent (never buried in unreadable 40-page fine print), breach notification duties, purpose specificity, and strict penalties when organizations hoard or resell student/citizen PII loosely.'
      },
      {
        heading: '3. Sources of Algorithmic Bias and Proxy Discrimination',
        body: 'Even removing sensitive fields (gender, caste, race) does NOT prevent biased ML models if correlated proxies (pin code, school tier, shopping patterns) encode historical inequity or if underrepresented groups lack labeled samples!'
      },
      {
        heading: '4. Explainability, Contestability, and Fairness Metrics',
        body: 'High-stakes automated screening (loans, hiring, exam proctoring) demands clear explanation paths and human appeals. Mathematically, multiple fairness notions (Demographic Parity vs Equalized Odds) often conflict simultaneously, requiring thoughtful domain governance.'
      }
    ],
    examples: [
      {
        problem: 'Scenario 1: Audit an attendance/proctoring camera system failing disproportionately on darker skin tones.',
        steps: [
          'Step 1: Measure False-Rejection / Flag error rates DISAGGREGATED across demographic subgroups rather than overall average accuracy alone.',
          'Step 2: Balance training evaluation benchmarks, add explicit low-confidence human escalation, and avoid punitive auto-fail triggers.'
        ]
      },
      {
        problem: 'Scenario 2: Why can anonymized public datasets STILL de-anonymize individuals?',
        steps: [
          'Step 1: Removing Name/Email leaves quasi-identifiers (5-digit ZIP + birth date + gender uniquely identify ~87% of US residents!).',
          'Step 2: Apply k-anonymity / differential privacy noise before releasing aggregate analytics publicly.'
        ]
      }
    ],
    summary: [
      'Privacy by Design embeds minimization and access guards BEFORE databases are created.',
      'Stripping protected columns alone fails to eliminate proxy bias inside high-dimensional features.',
      'Always disaggregate ML error metrics across demographic subgroups during audit.',
      'Automated high-impact rejections should always retain transparent human review appeal routes.',
      'Store only minimal operational logs and purge temporary verification/upload artifacts cleanly.'
    ],
    questions: [
      '1. Contrast Privacy by Design against bolt-on cookie banners added right before launch.',
      '2. Explain why Demographic Parity and Calibration cannot generally both hold when base rates differ.',
      '3. Describe two historical causes of dataset bias (sampling bias vs historical label bias).',
      '4. Outline four key user rights provided under modern data protection laws (access, correction, erasure, withdrawal).',
      '5. How does Differential Privacy protect aggregate database statistics against linkage re-identification?'
    ]
  },
  {
    subjectCode: 'ETHICS',
    subjectName: 'Ethics and Professional Practice',
    filename: '03-safety-critical-systems-and-whistleblowing.pdf',
    unit: 'Unit 3: Safety Engineering, Fault Tolerance, Therac-25 Lessons, and Whistleblowing',
    title: 'Safety-Critical Systems and Whistleblowing',
    syllabusNote: 'Covers risk assessment, fail-safe design, historic software disaster lessons, and responsible escalation. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Safety-Critical Software Engineering Lessons',
        body: 'Historic tragedies (such as Therac-25 radiation overdoses caused by race conditions, missing hardware safety interlocks, and cryptic error codes, or Boeing 737 MAX MCAS single-sensor trust) prove software bugs kill when defense-in-depth hardware interlocks and rigorous system-safety audits are stripped away.'
      },
      {
        heading: '2. Hazard Analysis, Fail-Safe Defaults, and Redundancy',
        body: 'Run FMEA / Fault-Tree hazard analysis upfront. Enforce fail-safe default behavior (if brake/valve sensor dies, default safely rather than accelerating blindly!), hardware/software sanity assertions, and independent N-version voting sensors on critical loops.'
      },
      {
        heading: '3. Responsible Escalation Before Public Whistleblowing',
        body: 'When discovering serious hidden safety/privacy hazards: (1) verify reproducible technical evidence carefully; (2) escalate clearly through team lead, engineering manager, and internal ethics/compliance channels documenting facts objectively; (3) reserve external regulatory whistleblowing as disciplined last resort when internal leadership stonewalls imminent public danger.'
      },
      {
        heading: '4. Honest System Limits and Uncertainty Communication',
        body: 'Never market probabilistic AI classifiers or non-certified tools as "100% autonomous" or safety-certified when rigorous testing boundaries have not been proven.'
      }
    ],
    examples: [
      {
        problem: 'Scenario 1: Identify three preventable engineering failures behind the Therac-25 disaster.',
        steps: [
          'Step 1: Removed physical mechanical safety interlocks trusting untested reused legacy assembly software.',
          'Step 2: Concurrent keyboard-editing race condition corrupted beam-mode settings when technicians typed fast.',
          'Step 3: Masked dangerous hardware faults behind cryptic uninformative "Malfunction 54" UI warnings.'
        ]
      },
      {
        problem: 'Scenario 2: Compare Single-Sensor Reliance vs Dual/Triple Voting Redundancy in flight/vehicle control.',
        steps: [
          'Step 1: Trusting one unvalidated Angle-of-Attack sensor allows a single faulty wire to force continuous nose-down trim.',
          'Step 2: Cross-checking redundant physical sensors flags disagreement immediately cleanly alerting pilots and disabling bad automation.'
        ]
      }
    ],
    summary: [
      'Never rely purely on software checks when physical hardware safety interlocks protect human lives.',
      'Reusing "working" legacy modules into new real-time architectures STILL requires full safety re-verification!',
      'Clear error messages and operator visibility prevent operators from overriding real danger alerts repeatedly.',
      'Document reproducible bug hazards objectively before escalating internally or externally.',
      'False confidence from unvalidated test simulations creates systemic engineering blind spots.'
    ],
    questions: [
      '1. Summarize the core software + organizational failures behind the Ariane 5 Flight 501 integer-overflow crash.',
      '2. Explain FMEA (Failure Modes and Effects Analysis) vs Fault Tree Analysis (FTA).',
      '3. Outline De George criteria assessing when external whistleblowing becomes morally justified.',
      '4. Why is "alert fatigue" dangerous in hospital and cockpit monitoring interfaces?',
      '5. How should engineers design fail-safe states for autonomous campus shuttles on LiDAR occlusion?'
    ]
  },
  {
    subjectCode: 'ETHICS',
    subjectName: 'Ethics and Professional Practice',
    filename: '04-cyber-law-contracts-and-professional-practice.pdf',
    unit: 'Unit 4: Cyber Law Fundamentals, Contracts/SLAs, Vulnerability Disclosure, and Careers',
    title: 'Cyber Law, Contracts, and Professional Practice',
    syllabusNote: 'Covers authorized testing, coordinated vulnerability disclosure, SaaS SLAs, and lifelong engineering craft. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Computer Misuse, Authorization, and Responsible Disclosure',
        body: 'Port-scanning, probing auth bypasses, or downloading restricted server files WITHOUT explicit written authorization violates cyber-crime statutes (such as India IT Act Section 43/66 and CFAA equivalents), even with benign intentions! Security researchers practice Coordinated Vulnerability Disclosure strictly inside defined Bug Bounty rules.'
      },
      {
        heading: '2. Contracts, NDAs, Non-Competes, and Open-Source Provenance',
        body: 'Read employment IP assignment clauses carefully before mixing personal weekend repos on employer laptops. Honor SaaS Service Level Agreements (SLAs), GDPR Data Processing Agreements, and software warranty disclaimers transparently.'
      },
      {
        heading: '3. Inclusive Engineering Teams and Psychological Safety',
        body: 'High-performing teams foster respectful peer code reviews (critique code designs constructively, never attack people!), clear documentation, and psychological safety where junior interns can flag production risks openly without ridicule.'
      },
      {
        heading: '4. Lifelong Learning and Technical Stewardship',
        body: 'Frameworks churn quickly while CS foundations (algorithms, OS, databases, networks, security) endure cleanly. Stay current by reading primary specs/RFCs, verifying claims experimentally, mentoring peers, and giving back responsibly.'
      }
    ],
    examples: [
      {
        problem: 'Scenario 1: Student discovers an unprotected SQL/file-exposure bug on an external live website.',
        steps: [
          'Step 1: STOP immediately; NEVER exfiltrate extra student records, modify data, or probe deeper without permission!',
          'Step 2: Record minimal proof-of-concept steps responsibly and report privately to the institution security contact / official disclosure inbox.'
        ]
      },
      {
        problem: 'Scenario 2: Avoid employer vs personal IP entanglement on side projects.',
        steps: [
          'Step 1: Develop personal open-source projects strictly on personal hardware, off work hours, using zero proprietary company libraries.',
          'Step 2: Clarify IP invention agreements with HR proactively if building related software.'
        ]
      }
    ],
    summary: [
      'Security testing requires explicit prior written authorization; good intentions do not legalize unauthorized access.',
      'Write constructive, objective code reviews focused strictly on correctness, readability, and security.',
      'Verify open-source licenses and third-party dependency advisories before shipping software.',
      'Respect boundaries between personal side repos and employer-owned machines/hours.',
      'Strong engineering ethics protect both users and your long-term professional reputation.'
    ],
    questions: [
      '1. Explain Coordinated Vulnerability Disclosure (90-day timeline) vs full zero-day publication.',
      '2. Why is probing a live college portal for weaknesses without authorization risky legally even if nothing is damaged?',
      '3. List four key clauses software engineers should inspect in employment offer agreements.',
      '4. Contrast destructive nitpicking vs constructive technical mentoring in pull-request reviews.',
      '5. How do CVE/CVSS scores guide urgent security patch prioritization?'
    ]
  }
];

generateSemesterPdfs(8, UNITS).catch((err) => {
  console.error('Failed to generate Semester 8 notes:', err);
  process.exit(1);
});
