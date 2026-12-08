import { randomBytes } from "crypto";
import { PrismaClient, UserRole, ProductKind, ItemType, WebinarStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function makeLessons(
  prefix: string,
  specs: Array<{ title: string; duration: string; isFree?: boolean; topic: string }>
) {
  return specs.map((spec, idx) => ({
    title: spec.title,
    duration: spec.duration,
    isFree: Boolean(spec.isFree),
    sortOrder: idx + 1,
    videoUrl: "",
    resourceName: `${prefix}-lesson-${idx + 1}-starter-kit.md`,
    takeaways: [
      `Core architecture pattern for ${spec.topic}`,
      `Production checklist and common failure modes to avoid`,
      `Reusable template snippet ready for immediate team rollout`,
    ].join("\n"),
    contentMd: `### Lesson Overview\n\nIn **${spec.title}**, we walk step-by-step through how high-performing product and engineering teams implement **${spec.topic}** in production.\n\n### Practical Implementation Steps\n\n1. **Define Clear Input & Output Contracts:** Document strict schemas and expected edge cases before writing orchestration logic.\n2. **Instrument Measurable Signals:** Capture latency, accuracy, and operator confidence scores on every iteration.\n3. **Ship Incrementally with Guardrails:** Roll out changes behind deterministic assertions and human-in-the-loop checkpoints.\n\n### Hands-On Exercise\n\nDownload the attached starter brief (\`${prefix}-lesson-${idx + 1}-starter-kit.md\`), apply the framework to one active workflow in your organization, and share any blockers in the **Student Q&A** section below.`,
  }));
}

export async function seedDemoData() {
  console.log("Seeding Skill 365 LMS database...");

  // Clear existing data cleanly in dependency order so seed is idempotent
  await prisma.question.deleteMany();
  await prisma.webinarRegistration.deleteMany();
  await prisma.productAccess.deleteMany();
  await prisma.lessonProgress.deleteMany();
  await prisma.enrollment.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.lesson.deleteMany();
  await prisma.module.deleteMany();
  await prisma.course.deleteMany();
  await prisma.product.deleteMany();
  await prisma.webinar.deleteMany();
  await prisma.user.deleteMany();

  // Local sample data only. There is no shared demo password: one is generated
  // for each seed run (or taken from DEMO_PASSWORD) and printed below.
  const demoPassword = process.env.DEMO_PASSWORD || randomBytes(9).toString("base64url");
  const passwordHash = await bcrypt.hash(demoPassword, 10);

  const jordan = await prisma.user.create({
    data: {
      email: "learner@demo.skill365.test",
      name: "Jordan Taylor",
      passwordHash,
      role: UserRole.LEARNER,
      title: "Product Operations Lead",
      studyStreak: 12,
    },
  });

  const elena = await prisma.user.create({
    data: {
      email: "trainer@demo.skill365.test",
      name: "Elena Vance",
      passwordHash,
      role: UserRole.TRAINER,
      title: "Staff AI Architect · 12+ yrs engineering",
      avatarUrl: "/images/avatar-elena.png",
      studyStreak: 0,
    },
  });

  const marcus = await prisma.user.create({
    data: {
      email: "marcus@demo.skill365.test",
      name: "Marcus Chen",
      passwordHash,
      role: UserRole.TRAINER,
      title: "Principal Product Designer",
      avatarUrl: "/images/avatar-marcus.png",
      studyStreak: 0,
    },
  });

  const priya = await prisma.user.create({
    data: {
      email: "priya@demo.skill365.test",
      name: "Priya Nair",
      passwordHash,
      role: UserRole.TRAINER,
      title: "Staff Growth Analytics Lead",
      avatarUrl: "/images/avatar-priya.png",
      studyStreak: 0,
    },
  });

  const admin = await prisma.user.create({
    data: {
      email: "admin@demo.skill365.test",
      name: "Alex Rivera",
      passwordHash,
      role: UserRole.ADMIN,
      title: "Platform Director",
      studyStreak: 0,
    },
  });

  // 1. Courses (3 recorded courses matching Stitch)
  const aiCourse = await prisma.course.create({
    data: {
      slug: "ai-workflow-architecture",
      title: "AI Workflow Architecture",
      subtitle:
        "Design reliable prompt chains, automated evaluation loops, and production-ready AI pipelines that hold up under real team workloads.",
      description:
        "Design reliable prompt chains, evaluation loops, and automated knowledge pipelines for real teams.",
      category: "AI & Automation",
      level: "Intermediate",
      priceCents: 8900,
      rating: 4.9,
      reviewCount: 412,
      durationLabel: "6.5 hrs",
      lessonCountLabel: "14 lessons · 6.5 hrs",
      imageUrl: "/images/course-ai-workflow.jpg",
      updatedLabel: "Updated Dec 2026",
      instructorId: elena.id,
      outcomesJson: JSON.stringify([
        "Structure deterministic multi-step prompt chains with strict JSON schemas.",
        "Build automated evaluation suites to catch regressions before release.",
        "Connect external APIs, webhooks, and human-in-the-loop approval gates.",
        "Package reusable workflow templates and prompts for your entire team.",
      ]),
      modules: {
        create: [
          {
            title: "Module 1: Foundations & Prompt Chaining",
            icon: "folder_open",
            durationLabel: "4 lessons · 1h 35m",
            sortOrder: 1,
            lessons: {
              create: makeLessons("ai-m1", [
                {
                  title: "1.1 Anatomy of a Reliable Workflow",
                  duration: "18:20",
                  isFree: true,
                  topic: "deterministic multi-step AI workflows",
                },
                {
                  title: "1.2 Structured Outputs & Schema Contracts",
                  duration: "24:10",
                  isFree: true,
                  topic: "JSON Schema enforcement and typed extraction",
                },
                {
                  title: "1.3 Context Budgeting & Memory Windows",
                  duration: "25:40",
                  topic: "sliding context compaction and retrieval relevance",
                },
                {
                  title: "1.4 Deterministic Fallbacks & Temperature Tuning",
                  duration: "26:50",
                  topic: "confidence thresholds and safe retry patterns",
                },
              ]),
            },
          },
          {
            title: "Module 2: Evaluation Loops & Guardrails",
            icon: "fact_check",
            durationLabel: "3 lessons · 1h 40m",
            sortOrder: 2,
            lessons: {
              create: makeLessons("ai-m2", [
                {
                  title: "2.1 Golden Datasets & Scoring Rubrics",
                  duration: "32:00",
                  topic: "golden evaluation datasets and LLM-as-a-judge rubrics",
                },
                {
                  title: "2.2 Fallback Routing & Retry Policies",
                  duration: "28:15",
                  topic: "tiered model routing and graceful degradation",
                },
                {
                  title: "2.3 Automated Regression CI Suites",
                  duration: "39:45",
                  topic: "continuous evaluation gates on every prompt change",
                },
              ]),
            },
          },
          {
            title: "Module 3: Tool Calling & API Orchestration",
            icon: "hub",
            durationLabel: "4 lessons · 1h 55m",
            sortOrder: 3,
            lessons: {
              create: makeLessons("ai-m3", [
                {
                  title: "3.1 Designing Safe Function Interfaces",
                  duration: "29:40",
                  topic: "strict tool schemas and parameter validation",
                },
                {
                  title: "3.2 Webhook Triggers & Async Job Queues",
                  duration: "27:20",
                  topic: "event-driven background orchestration",
                },
                {
                  title: "3.3 Human-in-the-Loop Approval Gates",
                  duration: "31:00",
                  topic: "pause-and-resume operator review workflows",
                },
                {
                  title: "3.4 Idempotency & Rate-Limit Backoff",
                  duration: "27:00",
                  topic: "resilient API integrations under burst traffic",
                },
              ]),
            },
          },
          {
            title: "Module 4: Production Deployment & Monitoring",
            icon: "rocket_launch",
            durationLabel: "3 lessons · 1h 20m",
            sortOrder: 4,
            lessons: {
              create: makeLessons("ai-m4", [
                {
                  title: "4.1 Cost Telemetry & Latency Budgets",
                  duration: "26:10",
                  topic: "token accounting, caching, and SLA budgets",
                },
                {
                  title: "4.2 Prompt Versioning & Shadow Rollouts",
                  duration: "28:50",
                  topic: "canary releases for AI pipeline updates",
                },
                {
                  title: "4.3 Production Runbooks & Incident Audits",
                  duration: "25:00",
                  topic: "traceability logs and audit-ready runbooks",
                },
              ]),
            },
          },
        ],
      },
    },
    include: { modules: { include: { lessons: true }, orderBy: { sortOrder: "asc" } } },
  });

  const figmaCourse = await prisma.course.create({
    data: {
      slug: "design-systems-in-figma",
      title: "Design Systems in Figma",
      subtitle:
        "Build scalable token libraries, accessible component kits, and developer-ready handoff specs that stay in sync with code.",
      description:
        "Build scalable token libraries, accessible component kits, and developer-ready handoff specs.",
      category: "Product Design",
      level: "All Levels",
      priceCents: 7900,
      rating: 4.9,
      reviewCount: 328,
      durationLabel: "8.0 hrs",
      lessonCountLabel: "18 lessons · 8.0 hrs",
      imageUrl: "/images/course-design-systems.jpg",
      updatedLabel: "Updated Dec 2026",
      instructorId: marcus.id,
      outcomesJson: JSON.stringify([
        "Architect semantic light and dark color tokens using Figma Variables.",
        "Build responsive auto-layout component APIs with clean variant matrices.",
        "Audit WCAG AA/AAA contrast, focus rings, and keyboard navigation states.",
        "Automate design-to-code token exports directly into Tailwind and CSS variables.",
      ]),
      modules: {
        create: [
          {
            title: "Module 1: Design Tokens & Foundations",
            icon: "palette",
            durationLabel: "5 lessons · 2h 05m",
            sortOrder: 1,
            lessons: {
              create: makeLessons("figma-m1", [
                { title: "1.1 System Audit & UI Inventory", duration: "22:00", isFree: true, topic: "interface inventory" },
                { title: "1.2 Primitive vs. Semantic Color Tokens", duration: "26:15", isFree: true, topic: "semantic design tokens" },
                { title: "1.3 Typography Scales & Fluid Rhythm", duration: "24:40", topic: "8px spacing & type scales" },
                { title: "1.4 Surface Layering & Elevation", duration: "25:30", topic: "tonal surface hierarchy" },
                { title: "1.5 Multi-Brand & Dark Mode Modes", duration: "26:35", topic: "light/dark variable collections" },
              ]),
            },
          },
          {
            title: "Module 2: Accessible Component Architecture",
            icon: "widgets",
            durationLabel: "5 lessons · 2h 15m",
            sortOrder: 2,
            lessons: {
              create: makeLessons("figma-m2", [
                { title: "2.1 Auto-Layout Mastery & Constraints", duration: "28:00", topic: "responsive auto-layout" },
                { title: "2.2 Button, Badge & Interactive States", duration: "24:20", topic: "state matrices & focus rings" },
                { title: "2.3 Form Controls & Validation Patterns", duration: "27:45", topic: "accessible inputs & error states" },
                { title: "2.4 Data Tables & Responsive Cards", duration: "29:15", topic: "flexible card templates" },
                { title: "2.5 WCAG Contrast & Screen Reader Annotations", duration: "25:40", topic: "accessibility QA" },
              ]),
            },
          },
          {
            title: "Module 3: Library Governance & Documentation",
            icon: "menu_book",
            durationLabel: "4 lessons · 1h 50m",
            sortOrder: 3,
            lessons: {
              create: makeLessons("figma-m3", [
                { title: "3.1 Component Props & Slot Patterns", duration: "27:10", topic: "composable Figma slots" },
                { title: "3.2 Versioning, Branching & Reviews", duration: "26:40", topic: "design system branching" },
                { title: "3.3 Writing Clear Usage Guidelines", duration: "28:10", topic: "living component docs" },
                { title: "3.4 Adoption Metrics & Team Office Hours", duration: "28:00", topic: "scaling adoption" },
              ]),
            },
          },
          {
            title: "Module 4: Developer Handoff & Code Sync",
            icon: "code",
            durationLabel: "4 lessons · 1h 50m",
            sortOrder: 4,
            lessons: {
              create: makeLessons("figma-m4", [
                { title: "4.1 Dev Mode Specs & Redlines", duration: "24:30", topic: "developer handoff specs" },
                { title: "4.2 Exporting Tokens to Tailwind & CSS", duration: "31:00", topic: "JSON to Tailwind CSS pipelines" },
                { title: "4.3 Visual Regression & Parity Checks", duration: "26:30", topic: "design-code parity testing" },
                { title: "4.4 Capstone: Publishing Your Kit v1.0", duration: "28:00", topic: "publishing a production UI kit" },
              ]),
            },
          },
        ],
      },
    },
    include: { modules: { include: { lessons: true }, orderBy: { sortOrder: "asc" } } },
  });

  const sqlCourse = await prisma.course.create({
    data: {
      slug: "growth-analytics-and-sql",
      title: "Growth Analytics & SQL",
      subtitle:
        "Measure retention cohorts, funnel conversion, and revenue attribution with clean, maintainable SQL queries.",
      description:
        "Measure retention cohorts, funnel conversion, and revenue attribution with clean SQL queries.",
      category: "Data & Growth",
      level: "Practical",
      priceCents: 6900,
      rating: 4.8,
      reviewCount: 274,
      durationLabel: "5.5 hrs",
      lessonCountLabel: "12 lessons · 5.5 hrs",
      imageUrl: "/images/course-growth-sql.png",
      updatedLabel: "Updated Nov 2026",
      instructorId: priya.id,
      outcomesJson: JSON.stringify([
        "Write modular CTE-based SQL queries for product and revenue analytics.",
        "Build weekly and monthly retention cohort matrices from raw event logs.",
        "Diagnose activation drop-offs across multi-step signup and checkout funnels.",
        "Attribute LTV and expansion revenue cleanly across acquisition channels.",
      ]),
      modules: {
        create: [
          {
            title: "Module 1: Clean Event Modeling & CTEs",
            icon: "database",
            durationLabel: "3 lessons · 1h 20m",
            sortOrder: 1,
            lessons: {
              create: makeLessons("sql-m1", [
                { title: "1.1 Event Taxonomy for Growth Teams", duration: "24:00", isFree: true, topic: "clean product event schemas" },
                { title: "1.2 Readable Common Table Expressions", duration: "27:30", isFree: true, topic: "composable SQL CTEs" },
                { title: "1.3 Deduplicating Sessions & Identity", duration: "28:30", topic: "user identity stitching" },
              ]),
            },
          },
          {
            title: "Module 2: Funnel Conversion & Activation",
            icon: "filter_alt",
            durationLabel: "3 lessons · 1h 25m",
            sortOrder: 2,
            lessons: {
              create: makeLessons("sql-m2", [
                { title: "2.1 Ordered Multi-Step Funnel SQL", duration: "29:15", topic: "time-bounded funnel queries" },
                { title: "2.2 Time-to-Value & Activation Thresholds", duration: "27:45", topic: "aha-moment analytics" },
                { title: "2.3 Segmenting Drop-Off by Channel", duration: "28:00", topic: "channel-level diagnostics" },
              ]),
            },
          },
          {
            title: "Module 3: Cohort Retention Matrices",
            icon: "grid_on",
            durationLabel: "3 lessons · 1h 25m",
            sortOrder: 3,
            lessons: {
              create: makeLessons("sql-m3", [
                { title: "3.1 Generating Retention Triangles in SQL", duration: "31:00", topic: "window functions & cohort math" },
                { title: "3.2 N-Day vs. Unbounded Retention", duration: "26:20", topic: "measuring habitual usage" },
                { title: "3.3 Net Dollar Retention & Expansion", duration: "27:40", topic: "SaaS NRR calculations" },
              ]),
            },
          },
          {
            title: "Module 4: Attribution & Executive Dashboards",
            icon: "monitoring",
            durationLabel: "3 lessons · 1h 20m",
            sortOrder: 4,
            lessons: {
              create: makeLessons("sql-m4", [
                { title: "4.1 First-Touch, Last-Touch & Multi-Touch SQL", duration: "28:00", topic: "attribution modeling" },
                { title: "4.2 Experiment Readouts & Guardrail Metrics", duration: "26:40", topic: "A/B test SQL checks" },
                { title: "4.3 Presenting Weekly Growth Reviews", duration: "25:20", topic: "executive KPI storytelling" },
              ]),
            },
          },
        ],
      },
    },
    include: { modules: { include: { lessons: true }, orderBy: { sortOrder: "asc" } } },
  });

  // 2. Digital Products & Bundles (6 items matching Stitch)
  const notionProduct = await prisma.product.create({
    data: {
      slug: "notion-creator-course-os",
      kind: ProductKind.TEMPLATE,
      badge: "Template",
      icon: "dashboard_customize",
      title: "Notion Creator & Course OS",
      subtitle: "Notion Workspace · Instant Download",
      description:
        "A complete Notion operating system for planning course curricula, managing digital product launches, tracking sponsor pipelines, and organizing weekly content.",
      priceCents: 3900,
      teamPriceCents: 7900,
      imageUrl: "/images/product-notion-os.png",
      downloadFileName: "Notion-Creator-Course-OS-v2.4.md",
      highlightsJson: JSON.stringify([
        { label: "8 Dashboards", sub: "Linked databases" },
        { label: "1-Click", sub: "Duplicate to Notion" },
        { label: "Free Updates", sub: "Lifetime access" },
      ]),
      modulesJson: JSON.stringify([
        {
          icon: "menu_book",
          title: "Course Curriculum Builder",
          description: "Outline modules, script lessons, and track filming status in one kanban board.",
        },
        {
          icon: "calendar_month",
          title: "Launch & Content Calendar",
          description: "Coordinate newsletters, social posts, and product drops across channels.",
        },
        {
          icon: "payments",
          title: "Revenue & Sponsor CRM",
          description: "Log digital product sales, invoices, and partnership deliverables.",
        },
        {
          icon: "checklist",
          title: "Guided Setup Checklist",
          description: "Guided Setup Checklist — Step-by-step configuration guide to customize views for your workflow.",
        },
      ]),
    },
  });

  const kpiProduct = await prisma.product.create({
    data: {
      slug: "saas-financial-kpi-deck",
      kind: ProductKind.TEMPLATE,
      badge: "Template",
      icon: "monitoring",
      title: "SaaS Financial & KPI Deck",
      subtitle: "Sheets + Figma · 24 Slides",
      description:
        "Pre-built cohort forecasting spreadsheets paired with clean executive presentation slides for board meetings, fundraising updates, and quarterly business reviews.",
      priceCents: 4500,
      teamPriceCents: 8900,
      imageUrl: "/images/course-growth-sql.png",
      downloadFileName: "SaaS-Financial-KPI-Deck-Starter.md",
      highlightsJson: JSON.stringify([
        { label: "24 Slides", sub: "Figma + Deck layouts" },
        { label: "6 Models", sub: "Cohort & MRR sheets" },
        { label: "Instant", sub: "Editable formulas" },
      ]),
      modulesJson: JSON.stringify([
        {
          icon: "table_chart",
          title: "MRR & Cohort Forecast Model",
          description: "Automated expansion, churn, and payback period calculations ready for leadership.",
        },
        {
          icon: "slideshow",
          title: "24-Slide Board Presentation",
          description: "Crisp KPI summary, retention waterfall, and unit economics slide templates.",
        },
        {
          icon: "calculate",
          title: "CAC & LTV Sensitivity Matrix",
          description: "Scenario planner for testing pricing tiers and channel acquisition caps.",
        },
        {
          icon: "description",
          title: "Quarterly Narrative Template",
          description: "Structured memo framework pairing charts with clear strategic decisions.",
        },
      ]),
    },
  });

  const samplePrompts = [
    // Strategy & Memos (6)
    {
      id: "STR-01",
      category: "Strategy & Memos",
      title: "1-Page Executive Decision Memo",
      role: "VP of Product Operations",
      context: "Proposing [Initiative] with budget [Amount] and timeline [Quarter].",
      task: [
        "1. Summarize the customer problem using 2 quantified operational metrics.",
        "2. Present 3 evaluated options with explicit trade-offs and reversibility.",
        "3. Define Day-30 and Day-90 success thresholds with named owners.",
      ],
    },
    {
      id: "STR-02",
      category: "Strategy & Memos",
      title: "Quarterly Pricing & Packaging Stress Test",
      role: "Monetization Strategist",
      context: "Reviewing current tiers [Free / Pro / Team] across [Segment].",
      task: [
        "1. Identify value metrics where usage grows faster than willingness to pay.",
        "2. Spot tier cannibalization risks and propose clean upgrade triggers.",
        "3. Draft 3 A/B test hypotheses with primary guardrail metrics.",
      ],
    },
    {
      id: "STR-03",
      category: "Strategy & Memos",
      title: "Board Update & KPI Variance Narrative",
      role: "Chief Operating Officer",
      context: "Preparing [Q4 / Monthly] board packet covering ARR, NRR, and burn vs. plan.",
      task: [
        "1. Explain top 3 positive and negative KPI variances using root-cause drivers.",
        "2. Outline corrective actions with expected payback window and owner.",
        "3. Format into an executive-ready 450-word memo with a headline takeaway.",
      ],
    },
    {
      id: "STR-04",
      category: "Strategy & Memos",
      title: "Build vs. Buy Vendor Evaluation Matrix",
      role: "VP of Engineering & Operations",
      context: "Deciding whether to build [Capability] in-house or adopt [Vendor A, B].",
      task: [
        "1. Compare 12-month TCO including engineering maintenance and migration risk.",
        "2. Score security, compliance, SLA guarantees, and lock-in exit paths.",
        "3. Output a weighted decision matrix and clear recommendation memo.",
      ],
    },
    {
      id: "STR-05",
      category: "Strategy & Memos",
      title: "Annual Strategic Roadmap Prioritization Brief",
      role: "Head of Strategy",
      context: "Allocating [N] engineering squads across [Growth / Platform / AI] bets.",
      task: [
        "1. Stack-rank candidate bets by expected ARR impact, confidence, and effort.",
        "2. Explicitly list non-goals and de-prioritized workstreams to protect focus.",
        "3. Define quarterly milestones and kill-criteria for experimental bets.",
      ],
    },
    {
      id: "STR-06",
      category: "Strategy & Memos",
      title: "Go-to-Market Launch Readiness Post-Mortem",
      role: "Director of Product Marketing",
      context: "Reviewing [Launch Name] 14 days post-release across Sales, CS, and Web.",
      task: [
        "1. Compare day-14 adoption and pipeline conversion against launch targets.",
        "2. Surface enablement gaps reported by sales calls and support tickets.",
        "3. Deliver a prioritized 30-day optimization checklist across GTM teams.",
      ],
    },

    // Product & PRDs (6)
    {
      id: "PRD-01",
      category: "Product & PRDs",
      title: "Zero-to-One Product Requirements Document",
      role: "Principal Product Manager",
      context: "Scoping [New Capability] for [Target Persona] within [Constraint].",
      task: [
        "1. Articulate user problem statement, jobs-to-be-done, and out-of-scope items.",
        "2. Specify functional requirements, empty/error states, and instrumentation events.",
        "3. Include rollout phases, dependency risks, and measurable launch criteria.",
      ],
    },
    {
      id: "PRD-02",
      category: "Product & PRDs",
      title: "Experiment Hypothesis & Guardrail Spec",
      role: "Growth Product Manager",
      context: "Testing [UI / Pricing / Onboarding Change] at [Traffic Volume] weekly visitors.",
      task: [
        "1. State falsifiable hypothesis, primary OEC metric, and minimum detectable effect.",
        "2. Define counter-metrics (churn, latency, support tickets) that trigger rollback.",
        "3. Estimate sample duration and outline post-test segmentation plan.",
      ],
    },
    {
      id: "PRD-04",
      category: "Product & PRDs",
      title: "Competitive Feature Gap & Positioning Brief",
      role: "Principal Product Strategist",
      context: "Evaluating [Product] against [Competitor A, B] for [Target Segment].",
      task: [
        "1. Map core workflows where competitors create friction.",
        "2. Rank top 3 differentiation opportunities by user impact vs. build effort.",
        "3. Output a 1-page executive brief with measurable success metrics.",
      ],
    },
    {
      id: "PRD-06",
      category: "Product & PRDs",
      title: "Customer Onboarding Activation Audit",
      role: "Activation Product Manager",
      context: "Diagnosing drop-off between signup and first value moment in [Product].",
      task: [
        "1. Break down each setup step by cognitive load, data required, and time-to-value.",
        "2. Propose progressive disclosure and sample-data defaults to cut setup time.",
        "3. Define activation milestone events and 7-day retention correlation checks.",
      ],
    },
    {
      id: "PRD-08",
      category: "Product & PRDs",
      title: "AI Feature Evaluation Rubric & Edge Case Matrix",
      role: "Staff AI Product Manager",
      context: "Shipping an LLM-assisted workflow for [Task] with latency SLA [<2s].",
      task: [
        "1. Generate 15 adversarial and edge-case test inputs across failure modes.",
        "2. Define a 1-to-5 human grading rubric for accuracy, tone, and schema validity.",
        "3. Specify automatic fallback UX when model confidence drops below threshold.",
      ],
    },
    {
      id: "PRD-10",
      category: "Product & PRDs",
      title: "API Platform Migration & Deprecation Plan",
      role: "Platform Product Manager",
      context: "Sunset v1 [Endpoint / Webhook] used by [N] active enterprise integrations.",
      task: [
        "1. Segment affected customers by call volume and migration complexity.",
        "2. Draft a 90-day deprecation timeline with self-serve codemods and parity docs.",
        "3. Write customer-facing migration email templates and support escalation scripts.",
      ],
    },

    // UX & Research (6)
    {
      id: "UXR-01",
      category: "UX & Research",
      title: "Moderated Discovery Interview Discussion Guide",
      role: "Senior UX Researcher",
      context: "Conducting 45-minute interviews with [Role] on how they handle [Workflow].",
      task: [
        "1. Write non-leading warm-up and behavioral recall prompts anchored in recent tasks.",
        "2. Add follow-up probes to uncover workarounds, handoffs, and tool switching.",
        "3. Include a structured 10-minute debrief scorecard for immediate note synthesis.",
      ],
    },
    {
      id: "UXR-03",
      category: "UX & Research",
      title: "Jobs-to-be-Done Interview Synthesis",
      role: "Lead UX Researcher",
      context: "Analyzing [N] customer discovery transcripts for [Workflow].",
      task: [
        "1. Extract push/pull forces, anxieties, and existing workaround habits.",
        "2. Cluster findings into 4 actionable opportunity themes with verbatim quotes.",
        "3. Recommend highest-leverage onboarding improvements.",
      ],
    },
    {
      id: "UXR-05",
      category: "UX & Research",
      title: "In-App Survey & NPS Verbatim Theme Classifier",
      role: "Voice of Customer Lead",
      context: "Categorizing [N] open-text customer responses from [Q4 Survey / Churn Exit].",
      task: [
        "1. Group verbatims into mutually exclusive themes with sentiment polarity.",
        "2. Quantify mention frequency by plan tier and tenure cohort.",
        "3. Highlight top 5 urgent product fixes backed by representative customer quotes.",
      ],
    },
    {
      id: "UXR-07",
      category: "UX & Research",
      title: "Usability Test Friction & Severity Audit",
      role: "Principal Product Designer",
      context: "Reviewing task completion recordings for [Checkout / Onboarding Flow].",
      task: [
        "1. Tag hesitation points, misclicks, and copy misunderstandings by step.",
        "2. Assign P0-P2 severity scores based on task failure frequency.",
        "3. Propose concrete microcopy and layout fixes for immediate sprint pickup.",
      ],
    },
    {
      id: "UXR-09",
      category: "UX & Research",
      title: "WCAG AA Accessibility & Keyboard Flow Checklist",
      role: "Design Systems Accessibility Lead",
      context: "Auditing [Component / Multi-Step Modal] prior to GA release.",
      task: [
        "1. Verify tab order, focus trapping, Escape handling, and ARIA live announcements.",
        "2. Flag contrast ratios under 4.5:1 for body text and 3:1 for interactive borders.",
        "3. Provide remediations with exact semantic HTML and role attributes.",
      ],
    },
    {
      id: "UXR-11",
      category: "UX & Research",
      title: "Information Architecture & Navigation Tree Audit",
      role: "Staff UX Architect",
      context: "Reorganizing [Sidebar / Top Nav] as product surface grows beyond [N] tools.",
      task: [
        "1. Evaluate current label clarity, mental model alignment, and click depth.",
        "2. Propose a streamlined IA hierarchy with clear primary vs. secondary paths.",
        "3. Design a tree-testing validation script with 5 benchmark findability tasks.",
      ],
    },

    // Code & QA (6)
    {
      id: "QA-01",
      category: "Code & QA",
      title: "Database Schema & Migration Safety Reviewer",
      role: "Principal Backend Engineer",
      context: "Reviewing Prisma / SQL migration adding [Tables / Constraints] in production.",
      task: [
        "1. Flag lock-heavy DDL operations, missing indexes, and nullable backfill hazards.",
        "2. Verify foreign-key cascade behavior and unique constraint edge cases.",
        "3. Output a zero-downtime expand-and-contract migration checklist.",
      ],
    },
    {
      id: "QA-02",
      category: "Code & QA",
      title: "API Contract & Security Regression Reviewer",
      role: "Staff Platform Engineer",
      context: "Auditing [Endpoint / Service] handling authenticated user data.",
      task: [
        "1. Check auth boundaries, input validation, and IDOR edge cases.",
        "2. Verify idempotency, error response consistency, and rate-limit behavior.",
        "3. Output an actionable PR review checklist sorted by risk level.",
      ],
    },
    {
      id: "QA-03",
      category: "Code & QA",
      title: "Frontend Performance & Core Web Vitals Audit",
      role: "Staff Web Engineer",
      context: "Diagnosing LCP/INP/CLS regressions on [Next.js Route / Dashboard].",
      task: [
        "1. Identify heavy client bundles, unoptimized images, and layout-shift triggers.",
        "2. Recommend server-component boundaries, streaming, and memoization fixes.",
        "3. Prioritize quick wins by estimated millisecond savings.",
      ],
    },
    {
      id: "QA-05",
      category: "Code & QA",
      title: "Automated Test Suite Coverage Generator",
      role: "Senior QA Architect",
      context: "Writing end-to-end verification tests for [Feature Spec].",
      task: [
        "1. Map happy paths, boundary conditions, and permission denials.",
        "2. Specify deterministic test fixtures and cleanup assertions.",
        "3. Provide concise test cases ready for Playwright or Vitest.",
      ],
    },
    {
      id: "QA-07",
      category: "Code & QA",
      title: "Incident Post-Mortem & Root Cause Runbook",
      role: "Site Reliability Lead",
      context: "Documenting [Severity] outage affecting [Service] for [Duration].",
      task: [
        "1. Reconstruct blameless timeline from detection through mitigation and recovery.",
        "2. Separate proximate trigger from systemic contributing factors via 5-Whys.",
        "3. Assign dated preventive action items with automated alert thresholds.",
      ],
    },
    {
      id: "QA-09",
      category: "Code & QA",
      title: "LLM Output Validation & Prompt Injection Guardrail Check",
      role: "AI Security Engineer",
      context: "Hardening [AI Endpoint] processing untrusted user-supplied documents.",
      task: [
        "1. Test system-prompt boundary isolation against indirect injection payloads.",
        "2. Validate strict JSON schema parsing, output length limits, and PII redaction.",
        "3. Provide deterministic sanitizer rules and automated adversarial test cases.",
      ],
    },
  ];

  const promptProduct = await prisma.product.create({
    data: {
      slug: "executive-ai-prompt-library",
      kind: ProductKind.PROMPT_LIBRARY,
      badge: "Prompts",
      icon: "terminal",
      title: "Executive AI Prompt Library",
      subtitle: "24 Interactive Frameworks · Markdown Pack",
      description:
        "Battle-tested, structured prompt templates engineered for product specs, competitive teardowns, executive memos, and technical architecture reviews.",
      priceCents: 2900,
      teamPriceCents: 6900,
      downloadFileName: "Skill365-Executive-AI-Prompt-Library.md",
      highlightsJson: JSON.stringify([
        { count: "6", label: "Strategy & Memos" },
        { count: "6", label: "Product & PRDs" },
        { count: "6", label: "UX & Research" },
        { count: "6", label: "Code & QA" },
      ]),
      samplePromptsJson: JSON.stringify(samplePrompts),
    },
  });

  const uxKitProduct = await prisma.product.create({
    data: {
      slug: "ux-research-synthesis-kit",
      kind: ProductKind.PROMPT_LIBRARY,
      badge: "Prompts",
      icon: "psychology",
      title: "UX Research & Synthesis Kit",
      subtitle: "12 Interactive Prompts · Research Guides",
      description:
        "Turn raw user interview transcripts into affinity clusters, jobs-to-be-done frameworks, and executive-ready usability reports in minutes.",
      priceCents: 2400,
      teamPriceCents: 5900,
      downloadFileName: "Skill365-UX-Research-Synthesis-Kit.md",
      highlightsJson: JSON.stringify([
        { count: "3", label: "Discovery & JTBD" },
        { count: "3", label: "Usability & UX Audits" },
        { count: "3", label: "Product Strategy" },
        { count: "3", label: "PRD & Eval Rubrics" },
      ]),
      samplePromptsJson: JSON.stringify(
        samplePrompts.filter((p) => p.category === "UX & Research" || p.category === "Product & PRDs")
      ),
    },
  });

  await prisma.product.create({
    data: {
      slug: "complete-ai-builder-bundle",
      kind: ProductKind.BUNDLE,
      badge: "Bundle · Save 37%",
      icon: "inventory_2",
      title: "Complete AI Builder Bundle",
      subtitle: "1 Flagship Course + Notion OS + Executive Prompts",
      description:
        "Unlock our flagship AI Workflow Architecture course, Notion Creator OS template, and 24+ tested executive prompts in one discounted all-access package.",
      priceCents: 9900,
      compareAtCents: 15700,
      savingsBadge: "You save $58 (37% off)",
      imageUrl: "/images/bundle-ai-builder.png",
      highlightsJson: JSON.stringify([
        "Instant access to flagship course & downloads",
        "Lifetime updates for every included item",
        "Certificate of completion included",
      ]),
      bundleItemSlugs: JSON.stringify([
        "ai-workflow-architecture",
        "notion-creator-course-os",
        "executive-ai-prompt-library",
      ]),
    },
  });

  await prisma.product.create({
    data: {
      slug: "design-and-launch-toolkit",
      kind: ProductKind.BUNDLE,
      badge: "Bundle · Save 30%",
      icon: "layers",
      title: "Design & Launch Toolkit",
      subtitle: "Figma UI Kit + KPI Deck + Research Kit",
      description:
        "A unified design-to-launch package for solo founders, product leads, and digital educators shipping polished products end to end.",
      priceCents: 8900,
      compareAtCents: 12800,
      savingsBadge: "You save $39 (30% off)",
      imageUrl: "/images/course-design-systems.jpg",
      highlightsJson: JSON.stringify([
        "Full Design Systems in Figma recorded course",
        "SaaS Financial & KPI Deck (24 Slides + Sheets)",
        "UX Research & Synthesis Kit + lifetime updates",
      ]),
      bundleItemSlugs: JSON.stringify([
        "design-systems-in-figma",
        "saas-financial-kpi-deck",
        "ux-research-synthesis-kit",
      ]),
    },
  });

  // 3. Webinars (2 live webinars matching Stitch)
  const aiWebinar = await prisma.webinar.create({
    data: {
      slug: "building-reliable-ai-agents",
      title: "Building Reliable AI Agents for Daily Operations",
      description:
        "Learn how to structure tool calls, fallback checks, and human-in-the-loop approvals without brittle scripts.",
      badge: "Live Session · 24 Seats Left",
      icon: "videocam",
      scheduledAt: new Date("2026-12-12T16:00:00Z"),
      dateLabel: "Dec 12, 2026 · 11:00 AM EST",
      priceCents: 0,
      seatsTotal: 60,
      seatsBooked: 36,
      meetingUrl: "https://meet.skill365.edu/ai-agents-ops",
      status: WebinarStatus.UPCOMING,
      hostId: elena.id,
    },
  });

  await prisma.webinar.create({
    data: {
      slug: "designing-high-converting-digital-products",
      title: "Designing High-Converting Digital Products from Scratch",
      description:
        "A step-by-step teardown of packaging Notion templates, pricing tiers, and landing pages that convert.",
      badge: "Live Q&A + Replay",
      icon: "event",
      scheduledAt: new Date("2026-12-18T19:00:00Z"),
      dateLabel: "Dec 18, 2026 · 2:00 PM EST",
      priceCents: 1900,
      seatsTotal: 80,
      seatsBooked: 48,
      meetingUrl: "https://meet.skill365.edu/digital-product-teardown",
      status: WebinarStatus.UPCOMING,
      hostId: marcus.id,
    },
  });

  // 4. Seed Jordan's exact Dashboard state
  // Enrolled in all 3 courses
  await prisma.enrollment.create({
    data: {
      userId: jordan.id,
      courseId: aiCourse.id,
      progressPercent: 64,
    },
  });

  // Complete 9 of 14 lessons for AI Workflow Architecture, keeping 2.1 ("Golden Datasets & Scoring Rubrics") as the Next Up lesson!
  const aiLessons = aiCourse.modules.flatMap((m) => m.lessons);
  const nextUpTarget = aiLessons.find((l) => l.title.startsWith("2.1"));
  const completedAiLessons = aiLessons.filter((l) => l.id !== nextUpTarget?.id).slice(0, 9);
  for (const lesson of completedAiLessons) {
    await prisma.lessonProgress.create({
      data: {
        userId: jordan.id,
        lessonId: lesson.id,
        completed: true,
      },
    });
  }

  // Design Systems in Figma: 7 of 18 completed (39%)
  await prisma.enrollment.create({
    data: {
      userId: jordan.id,
      courseId: figmaCourse.id,
      progressPercent: 39,
    },
  });
  const figmaLessons = figmaCourse.modules.flatMap((m) => m.lessons).slice(0, 7);
  for (const lesson of figmaLessons) {
    await prisma.lessonProgress.create({
      data: {
        userId: jordan.id,
        lessonId: lesson.id,
        completed: true,
      },
    });
  }

  // Growth Analytics & SQL: 12 of 12 completed (100% + Certificate ready!)
  await prisma.enrollment.create({
    data: {
      userId: jordan.id,
      courseId: sqlCourse.id,
      progressPercent: 100,
      certificateCode: "S365-2026-GA9412",
      completedAt: new Date("2026-11-28T18:30:00Z"),
    },
  });
  const sqlLessons = sqlCourse.modules.flatMap((m) => m.lessons);
  for (const lesson of sqlLessons) {
    await prisma.lessonProgress.create({
      data: {
        userId: jordan.id,
        lessonId: lesson.id,
        completed: true,
      },
    });
  }

  // Digital Downloads owned by Jordan
  await prisma.productAccess.create({
    data: {
      userId: jordan.id,
      productId: notionProduct.id,
      licenseTier: "Solo",
    },
  });
  await prisma.productAccess.create({
    data: {
      userId: jordan.id,
      productId: promptProduct.id,
      licenseTier: "Solo",
    },
  });

  // Registered Webinar
  await prisma.webinarRegistration.create({
    data: {
      userId: jordan.id,
      webinarId: aiWebinar.id,
    },
  });

  // Seed historical orders for Admin analytics
  await prisma.order.create({
    data: {
      orderNumber: "S365-ORD-20261114",
      userId: jordan.id,
      customerName: jordan.name,
      customerEmail: jordan.email,
      totalCents: 15800,
      cardLast4: "4242",
      items: {
        create: [
          {
            itemType: ItemType.COURSE,
            itemSlug: aiCourse.slug,
            title: aiCourse.title,
            priceCents: 8900,
          },
          {
            itemType: ItemType.COURSE,
            itemSlug: sqlCourse.slug,
            title: sqlCourse.title,
            priceCents: 6900,
          },
        ],
      },
    },
  });

  await prisma.order.create({
    data: {
      orderNumber: "S365-ORD-20261126",
      userId: jordan.id,
      customerName: jordan.name,
      customerEmail: jordan.email,
      totalCents: 14700,
      cardLast4: "4242",
      items: {
        create: [
          {
            itemType: ItemType.COURSE,
            itemSlug: figmaCourse.slug,
            title: figmaCourse.title,
            priceCents: 7900,
          },
          {
            itemType: ItemType.PRODUCT,
            itemSlug: notionProduct.slug,
            title: notionProduct.title,
            licenseTier: "Solo",
            priceCents: 3900,
          },
          {
            itemType: ItemType.PRODUCT,
            itemSlug: promptProduct.slug,
            title: promptProduct.title,
            licenseTier: "Solo",
            priceCents: 2900,
          },
        ],
      },
    },
  });

  // Seed Student Q&A (answered + pending for Trainer Portal)
  if (nextUpTarget) {
    await prisma.question.create({
      data: {
        authorId: jordan.id,
        lessonId: nextUpTarget.id,
        body: "How many labeled golden examples do you recommend starting with before automating LLM-as-a-judge CI checks?",
        answer:
          "Start with 25-40 high-signal examples covering your top 3 happy paths and 5 real failure edge cases. Quality of the scoring rubric matters much more than dataset volume in week one.",
        responderId: elena.id,
        answeredAt: new Date("2026-12-01T15:10:00Z"),
      },
    });
  }

  if (aiLessons[0]) {
    await prisma.question.create({
      data: {
        authorId: jordan.id,
        lessonId: aiLessons[0].id,
        body: "Should retry policies trigger on schema validation errors or route straight to a fallback prompt?",
      },
    });
  }

  await prisma.question.create({
    data: {
      authorId: jordan.id,
      webinarId: aiWebinar.id,
      body: "Will you share the human-in-the-loop Slack webhook blueprint during the live session?",
    },
  });

  console.log("Seed completed successfully! Users:", {
    learner: jordan.email,
    trainer: elena.email,
    admin: admin.email,
  });
  if (!process.env.DEMO_PASSWORD) {
    console.log(`Sample accounts password for this local database: ${demoPassword}`);
  }
}

// Run directly (npm run db:seed): seed and exit. When imported by the app, only export.
if (typeof require !== "undefined" && require.main === module) {
  seedDemoData()
    .catch((e) => {
      console.error("Seed error:", e);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
