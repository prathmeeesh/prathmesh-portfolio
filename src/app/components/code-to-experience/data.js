// The source, deployment, and application-runtime paths are distinct on purpose.
export const CHAPTERS = [
  {
    id: "studio", index: "01", label: "The developer", kicker: "PRATHMESH PAWAR · SOFTWARE ENGINEER · C#/.NET · BACKEND SYSTEMS · AI-ENABLED APPLICATIONS",
    heading: "Software starts with", emphasis: "a human idea.",
    description: "I build reliable software across interfaces, backend services and relational databases, combining 2.5+ years of commercial C#/.NET development experience with postgraduate work in applied AI and intelligent software systems.",
    note: "Where Ideas Become Software. A real photograph begins this conceptual engineering journey.",
  },
  {
    id: "source", index: "02", label: "Source code", kicker: "THE SCREEN BECOMES THE WORLD",
    heading: "Writing", emphasis: "Maintainable Code",
    description: "The journey starts inside an IDE: a controller receives a request, validates its inputs, and delegates the work to application services.",
    note: "Illustrative C# snippet—not a claim that the pictured code is the Folio production source.",
  },
  {
    id: "build", index: "03", label: "Build & test", kicker: "SOURCE CONTROL → CONTINUOUS INTEGRATION",
    heading: "Testing", emphasis: "Before Release",
    description: "Working changes become commits on a feature branch, pass review and merge into main. The build pipeline then restores dependencies, compiles, runs automated tests and packages a release.",
    note: "Git records changes; CI builds and checks them.",
  },
  {
    id: "deploy", index: "04", label: "Deployment", kicker: "PUBLISH → HOST → HEALTH CHECKS",
    heading: "Delivering", emphasis: "to Production",
    description: "The packaged release travels into a data hall, is deployed to its configured host, started, and checked before users can interact with it.",
    note: "Deployment and runtime requests are different phases.",
  },
  {
    id: "request", index: "05", label: "HTTP request", kicker: "A REAL PERSON USES THE INTERFACE",
    heading: "Connecting Users", emphasis: "to Software",
    description: "A visitor searches the Folio catalogue. The browser sends GET /api/catalogue?search=reliable to the deployed application, and the request arrives at a server's network port.",
    note: "Route and response shape match the public read-only Folio demo. This is an explanatory request, not live telemetry.",
  },
  {
    id: "backend", index: "06", label: "Application logic", kicker: "MIDDLEWARE → ROUTING → CONTROLLER → SERVICE",
    heading: "Processing", emphasis: "Business Logic",
    description: "ASP.NET Core passes the request through its middleware pipeline, routing matches the catalogue endpoint, the controller validates the query, and an application service applies the catalogue rules.",
    note: "Middleware stage names are illustrative. Services and data access remain server-side.",
  },
  {
    id: "database", index: "07", label: "Database", kicker: "EF CORE → SQL SERVER → RECORDS",
    heading: "Managing Data", emphasis: "Reliably",
    description: "EF Core translates the search into a parameterised SQL query. SQL Server walks its index to the matching rows and returns records, not the application's source code.",
    note: "The vault, index and SQL text are conceptual. The records are the demo's synthetic catalogue.",
  },
  {
    id: "output", index: "08", label: "The result", kicker: "JSON → FRONTEND → RENDER",
    heading: "Building the", emphasis: "User Interface",
    description: "The API answers with JSON — items, total, page and page size. The browser turns that structure into a readable, searchable catalogue with clear availability.",
    note: "The panel runs on the sample records in your browser. The real Folio demo opens separately.",
  },
  {
    id: "experience", index: "09", label: "The experience", kicker: "THE PERSON AT THE END OF THE SYSTEM",
    heading: "Software", emphasis: "in Action",
    description: "Somewhere, someone looks for a book and finds it. That quiet moment is the point of every commit, build, request and query that came before it.",
    note: "Conceptual illustration: an anonymous, stylised figure in an invented library. The screen shows a local capture of Folio.",
  },
  {
    id: "work", index: "10", label: "Selected engineering", kicker: "THE WORK BEHIND THE STORY",
    heading: "My Engineering", emphasis: "Projects",
    description: "The animation is an invitation. The real value is in the applications, architectural decisions, constraints, and testing behind them.",
    note: "Project descriptions distinguish deployed demos from academic and source-only work.",
  },
  {
    id: "about", index: "11", label: "Experience & skills", kicker: "BEHIND THE IMPLEMENTATION",
    heading: "My Experience", emphasis: "and Skills",
    description: "2.5+ years of commercial C#/.NET development at Acssel Infotech, including an internship, and an MSc in Advanced Computer Science at the University of Leicester (award pending) focused on applied AI and intelligent software systems.",
    note: "Commercial experience, personal projects and academic AI work are listed separately, so each claim stays attributable.",
  },
  {
    id: "contact", index: "12", label: "Get in touch", kicker: "WHAT WE CAN ENGINEER NEXT",
    heading: "Let’s Work", emphasis: "Together",
    description: "I build backend systems and full-stack .NET applications, and AI-enabled software where reliability matters. Explore the work, download my CV, or get in touch about software engineering roles.",
    note: "From code to experience. From a laptop to a real product.",
  },
];

// Completed and deployed work only. Planned work lives in ROADMAP, labelled as such.
export const PROJECTS = [
  {
    "title": "Folio",
    "category": "FULL-STACK .NET / PERSONAL PROJECT",
    "status": "Live · read-only demo",
    "subtitle": "Library management, from catalogue to circulation.",
    "body": "A full-stack .NET 10 library application: catalogue search, accounts, lending and administration. The public demo is a read-only catalogue; account, borrowing and administrative actions are disabled.",
    "contribution": "REST APIs, SQL Server persistence through EF Core, authentication and application security, and transactional lending and inventory workflows.",
    "stack": "C# · ASP.NET Core 10 · Razor · EF Core · SQL Server · JWT",
    "href": "/work/folio",
    "linkText": "Read case study",
    "secondary": "https://prathmesh-library.runasp.net/",
    "secondaryText": "Open read-only demo",
    "source": "https://github.com/prathmeeesh/library-api",
    "sourceLabel": "Original .NET 8 API source",
    "image": "/projects/folio-overview.webp",
    "imageAlt": "Folio application overview with book catalogue and library navigation",
    "caption": "Local application capture. The public demo is read-only; the linked repository is the original .NET 8 API, not the full .NET 10 application."
  },
  {
    "title": "ResearchAI",
    "category": "APPLIED AI / MSc PROJECT · UNIVERSITY OF LEICESTER",
    "status": "Academic project · private source",
    "subtitle": "Smart AI-driven Personal Research Assistant.",
    "body": "Academic research discovery, saved papers, collections and notes, recommendations, AI summaries and evidence-scoped Q&A. Developed under the guidance of Dr Robert Free.",
    "contribution": "ASP.NET Core MVC and Identity, PostgreSQL through EF Core, academic API integration, context construction, semantic retrieval and provider fallback. Project record: 106 unit tests passing, 4 skipped; 11 PostgreSQL integration cases skipped.",
    "stack": "C# · ASP.NET Core MVC · EF Core · PostgreSQL · ASP.NET Core Identity · LLM APIs",
    "href": "/work/researchai",
    "linkText": "Read case study"
  },
  {
    "title": "Issue Tracker API",
    "category": "BACKEND / PUBLIC SOURCE",
    "status": "Public source",
    "subtitle": "Issues through a controlled, recorded workflow.",
    "body": "An ASP.NET Core 8 REST API for projects, issues, comments and status history, with controlled, recorded status transitions.",
    "contribution": "JWT with role-based authorisation, EF Core over SQL Server, Swagger/OpenAPI and a GitHub Actions build-and-test workflow. Historical local run: 55 tests passing, 52 of them HTTP integration tests on in-memory SQLite.",
    "stack": "C# · ASP.NET Core 8 · EF Core · SQL Server · JWT · xUnit · GitHub Actions",
    "href": "/work/issue-tracker",
    "linkText": "Read case study",
    "source": "https://github.com/prathmeeesh/IssueTrackerApi",
    "sourceLabel": "View source"
  },
  {
    "title": "Engineering Observatory",
    "category": "CREATIVE SOFTWARE ENGINEERING",
    "status": "This portfolio",
    "subtitle": "An engineering story you can explore.",
    "body": "This portfolio: a cinematic, scroll-driven engineering journey with direct access to the professional content.",
    "contribution": "One reversible scroll director, bounded frame decoding, an independent ambient video layer and accessible motion controls. Blender and photographic compositing, built with AI-assisted development and creative tooling.",
    "stack": "Next.js · React · GSAP · Three.js · Blender · FFmpeg · Playwright · Vercel",
    "href": "/work/observatory",
    "linkText": "Read case study",
    "source": "https://github.com/prathmeeesh/prathmesh-portfolio"
  }
];

// Commercial, project and academic capabilities are kept apart so each one stays attributable.
export const PROFILE = {
  positioning: "Software Engineer · C#/.NET · Backend Systems · AI-Enabled Applications",
  experience: {
    company: "Acssel Infotech Pvt. Ltd.",
    roles: [
      { title: "Junior Software Developer", dates: "July 2023 – August 2025" },
      { title: "Internship Trainee", dates: "January 2023 – July 2023" },
    ],
    summary: "Maintained and extended database-backed ASP.NET MVC business applications: business rules in C#, Razor views with JavaScript, HTML, CSS and Bootstrap, and SQL Server and MySQL data work in SSMS, with debugging, testing and release support.",
    domains: ["HealthCard", "Surrogacy", "Pharmacy", "Inventory", "HR workflows"],
  },
  education: [
    { degree: "MSc Advanced Computer Science", school: "University of Leicester", dates: "2025–2026", note: "Award pending formal confirmation",
      detail: "Applied AI and intelligent software systems: the ResearchAI project, Python and PyTorch coursework including a CIFAR-10 CNN model comparison, and cloud computing and automation." },
    { degree: "BSc Information Technology", school: "Pillai College of Arts, Commerce and Science", dates: "2020–2023" },
  ],
  skills: [
    { group: "Commercial experience", note: "Acssel Infotech", items: ["C#", ".NET", "ASP.NET MVC", "Razor Views", "JavaScript", "HTML", "CSS", "Bootstrap", "SQL Server", "MySQL", "SSMS"] },
    { group: "Project engineering", note: "Personal and academic projects", items: ["ASP.NET Core MVC & Web API", "REST APIs", "EF Core", "PostgreSQL", "ASP.NET Core Identity", "JWT & role-based authorisation", "Swagger / OpenAPI", "xUnit", "GitHub Actions", "Next.js & React"] },
    { group: "Applied AI", note: "Academic projects and coursework", items: ["LLM API integration", "Prompt & context construction", "Evidence-grounded Q&A", "Semantic search & embeddings", "Provider fallback", "Python", "PyTorch"] },
  ],
  about: "I’m Prathmesh, a software engineer working across interfaces, backend services and relational databases. My commercial foundation is C#/.NET: two and a half years at Acssel Infotech, from internship to junior developer, maintaining and extending database-backed business applications. My MSc at the University of Leicester took that foundation into applied AI — retrieval, context construction and evidence-grounded answers in ResearchAI. I’m looking for software engineering roles in .NET and backend development, and for AI-enabled application work where reliable engineering matters.",
};

// Direction, not delivery: every entry is labelled, none has a demo, screenshot or completion figure.
export const ROADMAP = [
  { title: "OpsPilot", label: "Planned", area: "Agentic AI · RAG · Enterprise software", body: "Flagship AI engineering application: an operations assistant with retrieval-augmented generation, agent orchestration and tool integration over enterprise knowledge, with human approval workflows, evaluation, observability and secure backend services." },
  { title: "VisionOps", label: "Planned", area: "Computer vision · Python · PyTorch", body: "Computer vision intelligence with OpenCV and PyTorch: object detection, model evaluation and operational dashboards — practical ML engineering beyond coursework." },
  { title: "Responsible AI", label: "Planned", area: "AI evaluation · Reliability · Governance", body: "An evaluation and governance platform: LLM evaluation, grounding assessment, safety and reliability checks, prompt regression testing, model comparison and AI risk reporting." },
  { title: "Cloud Incident Intelligence", label: "Planned", area: "Cloud engineering · Observability · AI", body: "Application telemetry, log analysis and incident correlation with event-driven processing, AI-assisted troubleshooting, cloud deployment and operational dashboards." },
  { title: "Lakehouse Data Analytics", label: "Planned", area: "Databricks · Spark · Machine learning", body: "Data ingestion and transformation pipelines on a lakehouse architecture, with analytical dashboards, predictive analytics and machine learning." },
  { title: "Fern & Amber / Anvi Jewels", label: "Planned", area: "Full-stack commerce · Multi-store", body: "A commerce platform scope: multi-store commerce with centralised inventory, order management, customer workflows, administrative dashboards, role-based access and business analytics." },
  { title: "AI Engineering & Career Assistant Suite", label: "In development", area: "AI assistant configuration · Workflows", body: "A configured set of AI assistants and workflows for engineering and career tasks. It is configuration and workflow design on existing models — not a newly trained model or an enterprise platform." },
];

// Secondary to the work above: areas of current study, with no certification or exam claims.
export const LEARNING = ["Azure cloud and AI application development", "Azure AI applications and agents", "Databricks machine learning and generative AI", "Python engineering", "Production RAG", "AI evaluation", "Cloud-native systems"];

// Synthetic catalogue published by the read-only Folio demonstration (GET /api/catalogue, checked 19 November
// 2026). The demo labels every title and description as synthetic demonstration content.
export const FOLIO_API = { search: "/api/catalogue", categories: "/api/catalogue/categories", page: "/catalogue", detail: "/book/{id}" };
export const FOLIO_BOOKS = [
  { id: 2, title: "Beneath the Paper Moon", author: "Alden Rowan", category: "Fiction" },
  { id: 7, title: "Building Reliable Web Services", author: "Rhea Calder", category: "Technology" },
  { id: 12, title: "Cities Built on Stories", author: "Hugo Merrin", category: "History" },
  { id: 11, title: "Journeys Through Deep Time", author: "Lena Thorne", category: "Science" },
  { id: 5, title: "Practical Patterns in Software", author: "Elena Marlow", category: "Technology" },
  { id: 6, title: "Signals and Systems Made Clear", author: "Ishan Merrow", category: "Technology" },
  { id: 9, title: "Small Worlds, Big Questions", author: "Nadia Solen", category: "Science" },
  { id: 15, title: "Teams That Learn", author: "Dorian Saye", category: "Business" },
  { id: 13, title: "The Atlas of Ancient Routes", author: "Amara Quill", category: "History" },
  { id: 1, title: "The Clockwork Orchard", author: "Mira Bellweather", category: "Fiction" },
  { id: 8, title: "The Curious Database", author: "Owen Halden", category: "Technology" },
  { id: 10, title: "The Geometry of Clouds", author: "Felix Norwyn", category: "Science" },
  { id: 4, title: "The Glass River", author: "Noah Ellery", category: "Fiction" },
  { id: 3, title: "The Lighthouse Archive", author: "Tessa Vale", category: "Fiction" },
  { id: 14, title: "The Thoughtful Startup", author: "Priya Fenwick", category: "Business" },
];
export const FOLIO_CATEGORIES = ["Business", "Fiction", "History", "Science", "Technology"];

// Client-side stand-in for GET /api/catalogue: the demo's parameter names and response shape
// ({ items, total, page, pageSize }); the matching rule here (title or author contains the text) is a simple approximation.
export function searchCatalogue({ search = "", category = "", page = 1, pageSize = 12 } = {}) {
  const q = search.trim().toLowerCase();
  const all = FOLIO_BOOKS.filter(book => (!q || book.title.toLowerCase().includes(q) || book.author.toLowerCase().includes(q))
    && (!category || book.category === category));
  const start = (page - 1) * pageSize;
  return { items: all.slice(start, start + pageSize).map(book => ({ ...book, isBorrowed: false })), total: all.length, page, pageSize };
}
