/** One step of "What happens behind it", also used as a step in the story's flow. */
export type DemoStep = {
  title: string;
  /** The line shown under the title before the demo has run. */
  idle: string;
  /** The longer sentence used in the story's "how it works". */
  note: string;
  tech: string[];
};

/** Everything the playable demo and the story teaser need for one project. */
export type Showcase = {
  tab: string;
  sub: string;
  what: string;
  meta: string;
  pitch: string;
  device: "phone" | "panel";
  controlsTitle: string;
  controlsHint: string;
  behindHint: string;
  steps: DemoStep[];
  also: string;
  /** The line that says the demo is a simulation. Every demo shows it. */
  sim: string;
  hook: string;
  big: string;
  cap: string;
  /** One short label per entry in `results`. */
  resultLabels: [string, string, string];
  /** A real screenshot for the story's results, with the line under it. */
  shot?: { src: string; alt: string; caption: string };
};

export type Project = {
  slug: string;
  title: string;
  category: string;
  context: string;
  year?: string;
  role?: string;
  teamType?: string;
  imageUrl: string;
  imageAlt: string;
  /** True while the image is a generated placeholder waiting for a real screenshot. */
  imageIsPlaceholder?: boolean;
  resultHeadline: string;
  summary: string;
  card: {
    problem: string;
    solution: string;
    result: string;
  };
  problem: string;
  solution: string;
  results: string[];
  repo?: string;
  demo?: string;
  technical: {
    stack: string[];
    howItsBuilt: string;
    decisions?: string[];
    tradeOffs?: string[];
    lessons?: string;
    nextSteps?: string[];
  };
  showcase: Showcase;
};

// Order is the order of the project tabs on the home page.
export const projects: Project[] = [
  {
    slug: "kasep",
    title: "Kasep",
    category: "MVPs & Internal Tools",
    context: "AI recipe app",
    year: "2025",
    role: "Fullstack AI Engineer",
    teamType: "Solo",
    imageUrl: "/projek_kasep.png",
    imageAlt: "Kasep app on a phone, showing a daily meal list with calories and AI-recommended recipes",
    resultHeadline: "Live MVP on AWS",
    summary: "An app that recognises the ingredients in a photo and suggests recipes you can cook with them.",
    card: {
      problem: "People often don't know what to cook with what they already have, which leads to waste.",
      solution: "Take a photo of your ingredients; the app recognises them and recommends recipes.",
      result: "A working, publicly deployed MVP running on AWS.",
    },
    problem:
      "People often don't know what to cook with the ingredients already in their kitchen, so food goes to waste and meals get repetitive.",
    solution:
      "I built an app where you take one photo of your ingredients. A custom-trained image model recognises them, and the app recommends recipes that use what you have.",
    results: [
      "Deployed a working, publicly accessible MVP on AWS.",
      "Recognises multiple ingredients in a single photo in real time.",
      "Goes from a raw photo to a recipe suggestion in one step.",
    ],
    technical: {
      stack: ["Python", "YOLO", "OpenCV", "FastAPI", "Docker", "AWS EC2"],
      howItsBuilt:
        "Images are sent to a FastAPI service on AWS EC2. A custom YOLO model detects the ingredients, the backend turns the detections into an ingredient list, and a recipe lookup returns matching recipes as JSON. The service is containerised with Docker.",
      decisions: [
        "YOLO for real-time object detection.",
        "Docker on AWS EC2 for a consistent, reproducible deployment.",
        "FastAPI for asynchronous image uploads.",
      ],
      tradeOffs: [
        "A smaller model for faster responses on mobile and web.",
        "A single EC2 deployment for simplicity instead of a serverless inference setup.",
      ],
      lessons:
        "Training data quality decides the outcome; overlapping ingredients need to be represented explicitly in training.",
      nextSteps: [
        "Move inference to a managed or serverless service for cost and scaling.",
        "Personalise recommendations based on user preferences.",
      ],
    },
    showcase: {
      tab: "Kasep",
      sub: "AI recipe app",
      what: "AI recipe app",
      meta: "2025 · built solo",
      pitch: "Take a photo of what's in your kitchen. Kasep recognises the ingredients and suggests what to cook.",
      device: "phone",
      controlsTitle: "Your kitchen",
      controlsHint: "Put up to six ingredients on the board, then take the photo.",
      behindHint: "The same three steps the real app runs, shown as they happen.",
      steps: [
        {
          title: "The photo goes to the server",
          idle: "Waiting for a photo.",
          note: "Images are sent to a FastAPI service on AWS EC2.",
          tech: ["FastAPI", "AWS EC2"],
        },
        {
          title: "A model I trained finds each ingredient",
          idle: "Nothing found yet.",
          note: "A custom YOLO model detects the ingredients, and the backend turns the detections into an ingredient list.",
          tech: ["YOLO"],
        },
        {
          title: "Recipes that use them come back",
          idle: "No recipes yet.",
          note: "A recipe lookup returns the matching recipes as JSON.",
          tech: [],
        },
      ],
      also: "The whole service is containerised with Docker.",
      sim: "This is a simulation with sample ingredients and recipes. The real app reads an actual photo with a custom-trained image model.",
      hook: "How I built and shipped Kasep on my own",
      big: "Live",
      cap: "MVP running on AWS",
      resultLabels: ["Live", "Real time", "One step"],
      shot: {
        src: "/projek_kasep.png",
        alt: "Screenshot of the live Kasep app on a phone, showing a daily meal list with calories and AI-recommended recipes.",
        caption: "A screenshot from the deployed app: a daily meal list with calories and AI-recommended recipes.",
      },
    },
  },
  {
    slug: "arabicara",
    title: "Arabicara",
    category: "AI & Workflow Automation",
    context: "Arabic learning app for visually impaired users",
    year: "2025",
    role: "Backend Engineer",
    teamType: "Team",
    imageUrl: "/case-studies/arabicara.svg",
    imageAlt: "Placeholder diagram: vocabulary text converted by a text-to-speech pipeline into an audio library",
    imageIsPlaceholder: true,
    resultHeadline: "Audio for thousands of Arabic words",
    summary:
      "The backend and content pipeline for a mobile app that helps visually impaired users learn Arabic, with audio generated automatically instead of produced by hand.",
    card: {
      problem: "Producing audio for thousands of Arabic words by hand was slow and held back new content.",
      solution: "An automated pipeline that generates the audio and turns photos of Arabic text into readable text.",
      result: "The audio library now covers thousands of Arabic words.",
    },
    problem:
      "Visually impaired learners depend on audio. Every vocabulary word needed a matching audio file, and producing thousands of them by hand was slow and held back new lessons.",
    solution:
      "I built the app's backend and an automated content pipeline. Text-to-speech generates the audio for each word, and an AI reader converts photos of Arabic text into text the app can read aloud. Audio and images are stored and delivered to the app automatically.",
    results: [
      "Generated pronunciations automatically, removing the need to record each word by hand.",
      "Built an audio library covering thousands of vocabulary words.",
      "Learners can turn a photo of Arabic text into text the app can work with.",
    ],
    technical: {
      stack: ["Node.js", "Express.js", "PostgreSQL", "Google Cloud Storage", "OpenAI API", "TTS"],
      howItsBuilt:
        "A Node.js (Express) REST API backed by PostgreSQL for users, progress, and gamification data. Generated audio and images are stored in Google Cloud Storage and served to the mobile app. OCR runs through the OpenAI API.",
      decisions: [
        "PostgreSQL for relational data such as user progress and gamification state.",
        "Google Cloud Storage for serving audio assets directly to the mobile app.",
        "OpenAI API for Arabic OCR accuracy.",
      ],
      tradeOffs: [
        "More setup work for cloud storage in exchange for long-term scalability and less load on the API server.",
        "External APIs for TTS and OCR instead of self-hosted models, to ship faster with good Arabic accuracy.",
      ],
      lessons:
        "Serving a lot of media to a mobile app needs deliberate caching and secure URL generation from the start.",
      nextSteps: [
        "Local caching for frequently played audio.",
        "An admin dashboard for editors to review and adjust generated audio.",
      ],
    },
    showcase: {
      tab: "Arabicara",
      sub: "Audio for learners",
      what: "Arabic learning app for visually impaired users",
      meta: "2025 · backend engineer in a team",
      pitch:
        "Learners who can't see the screen depend on audio. The pipeline I built makes the audio for every word automatically, so nobody records it by hand.",
      device: "phone",
      controlsTitle: "New words to add",
      controlsHint: "Pick a word. The pipeline turns it into audio the app can play.",
      behindHint: "What the content pipeline does each time a word is added.",
      steps: [
        {
          title: "The word is saved as text",
          idle: "Waiting for a word.",
          note: "The app's API is Node.js (Express) backed by PostgreSQL.",
          tech: ["Node.js", "Express.js", "PostgreSQL"],
        },
        {
          title: "Text-to-speech turns it into audio",
          idle: "No audio yet.",
          note: "Text-to-speech generates the audio for each word.",
          tech: ["TTS"],
        },
        {
          title: "The audio is stored and sent to the app",
          idle: "Nothing to send yet.",
          note: "Generated audio and images are stored in Google Cloud Storage and served to the mobile app.",
          tech: ["Google Cloud Storage"],
        },
      ],
      also: "A second path turns photos of Arabic text into text the app can read aloud. That reading runs through the OpenAI API.",
      sim: "This is a simulation with six sample words. The real library covers thousands of words. Sound plays only if your device has an Arabic voice.",
      hook: "How thousands of words got audio that nobody had to produce by hand",
      big: "Audio",
      cap: "for thousands of words",
      resultLabels: ["Generated speech", "Thousands", "Photo to text"],
    },
  },
  {
    slug: "ai-screening-service",
    title: "AI Screening Service",
    category: "AI & Workflow Automation",
    context: "Recruitment platform",
    year: "2025",
    role: "Backend / AI Engineer",
    teamType: "Team",
    imageUrl: "/case-studies/ai-screening.svg",
    imageAlt: "Placeholder diagram: CVs and a job description matched by an AI service into a ranked shortlist",
    imageIsPlaceholder: true,
    resultHeadline: "CV scores with matching skills",
    summary:
      "A service that reads CVs, compares them with a job description, and returns a compatibility score with the skills it found.",
    card: {
      problem: "Recruiters spent hours reading CVs by hand, and the results depended on who was reading.",
      solution: "An AI service that reads each CV against the job description and scores the fit.",
      result: "Recruiters can review a score alongside the matching skills for each CV.",
    },
    problem:
      "Recruiters were screening every CV by hand. It took hours per role, the results depended on who was reading, and it got worse as the number of applicants grew.",
    solution:
      "I built a service that reads each CV, compares it against the specific job description, and returns a compatibility score with the skills it found. The AI is grounded in the actual job requirements, so it scores against what the role needs.",
    results: [
      "Returned a fit score and the skills found in each CV.",
      "Gave reviewers a consistent first pass across applications for the same role.",
      "Delivered as an API that recruitment platforms can plug into.",
    ],
    technical: {
      stack: ["Python", "FastAPI", "RAG", "LLM", "REST API"],
      howItsBuilt:
        "A FastAPI microservice handles concurrent requests. CVs are parsed, embedded, and matched against job description context using vector retrieval before an LLM produces the score and extracted skills.",
      decisions: [
        "FastAPI for high concurrency and native async support.",
        "Retrieval-Augmented Generation (RAG) to ground evaluations in the job requirements and reduce hallucinations.",
        "Pydantic-validated responses for reliable integration with applicant tracking systems.",
      ],
      tradeOffs: [
        "Retrieving job context adds a step to each request. It gives the model more evidence to work with, but the score still needs review.",
        "A stateless API, leaving state to the client for simpler scaling.",
      ],
      lessons: "With messy, heavily formatted CVs, the AI is only as good as the cleaned data you give it.",
      nextSteps: [
        "A background queue for bulk CV uploads.",
        "An evaluation pipeline that benchmarks scores against recruiter decisions.",
      ],
    },
    showcase: {
      tab: "AI Screening",
      sub: "CV scoring",
      what: "CV screening for a recruitment platform",
      meta: "2025 · backend and AI engineer in a team",
      pitch:
        "Recruiters used to read every CV by hand. This service reads each CV against the job and returns a fit score with the skills it found.",
      device: "panel",
      controlsTitle: "What the job needs",
      controlsHint: "Switch requirements on or off, then screen the three sample CVs.",
      behindHint: "What the service does with every batch of CVs.",
      steps: [
        {
          title: "Each CV is read and cleaned up",
          idle: "Waiting for CVs.",
          note: "CVs are parsed and embedded.",
          tech: [],
        },
        {
          title: "It is compared with what this job needs",
          idle: "Nothing compared yet.",
          note: "Each CV is matched against the job description using vector retrieval.",
          tech: ["RAG"],
        },
        {
          title: "A score and the skills found come back",
          idle: "No scores yet.",
          note: "An LLM produces the score and the extracted skills.",
          tech: ["LLM"],
        },
      ],
      also: "It all runs as a FastAPI microservice that handles many requests at the same time.",
      sim: "This is a simulation with three sample CVs and a simple match count. The real service reads full CVs with an AI model grounded in the job description.",
      hook: "How hours of CV reading became a score",
      big: "Fit score",
      cap: "with matched skills",
      resultLabels: ["Fit score", "Less by hand", "An API"],
    },
  },
  {
    slug: "lead-discovery-automation",
    title: "Lead-discovery automation",
    category: "AI & Workflow Automation",
    context: "Company-research automation for client prospecting",
    imageUrl: "/case-studies/lead-discovery.svg",
    imageAlt: "Placeholder diagram: company sources flowing into an automated research pipeline that outputs a list of research briefs",
    imageIsPlaceholder: true,
    resultHeadline: "~50 manual lookups a day, automated",
    summary:
      "An automated research pipeline that finds and profiles potential client companies, replacing about 50 manual lookups a day.",
    card: {
      problem: "Finding and researching potential clients took about 50 manual lookups every day.",
      solution: "A pipeline that gathers public company information and turns it into short, consistent research briefs.",
      result: "The daily lookups run automatically; people review the results and decide who to contact.",
    },
    problem:
      "Finding new potential clients meant researching companies one by one: searching the web, opening their sites, and writing down what they do and whether they might be a fit. It added up to roughly 50 lookups a day of repetitive work.",
    solution:
      "I built a pipeline that does the research automatically. It collects public information about each company and uses an AI model to summarise it into the same short format every time. People stay in control: they review the briefs and decide who to contact.",
    results: [
      "Replaces roughly 50 manual company lookups per day.",
      "Every company is summarised in the same format, so they are easy to compare.",
      "Time goes into reviewing and outreach instead of copy-paste research.",
    ],
    technical: {
      stack: ["n8n", "Python", "LLM"],
      howItsBuilt:
        "A workflow orchestrates the steps: collect candidate companies, gather public information about each one, and have an LLM write a brief in a fixed format. Internal details are kept generic here on purpose.",
    },
    showcase: {
      tab: "Lead discovery",
      sub: "Company research",
      what: "Company research for client prospecting",
      meta: "automation pipeline",
      pitch:
        "Finding potential clients meant about 50 company lookups a day, done by hand. This pipeline does the research and writes every company up the same way.",
      device: "panel",
      controlsTitle: "Companies to look up",
      controlsHint: "Leave a company out if you like, then run the research and decide who to contact.",
      behindHint: "The pipeline's steps. A person still makes the final call.",
      steps: [
        {
          title: "Collect the companies to look at",
          idle: "Waiting to start.",
          note: "A workflow collects the candidate companies.",
          tech: ["n8n"],
        },
        {
          title: "Gather public information about each one",
          idle: "Nothing gathered yet.",
          note: "It gathers public information about each one.",
          tech: [],
        },
        {
          title: "An AI model writes each brief in the same format",
          idle: "No briefs yet.",
          note: "An LLM writes a brief in a fixed format.",
          tech: ["LLM"],
        },
        {
          title: "A person reviews and decides who to contact",
          idle: "Waiting for briefs.",
          note: "People stay in control: they review the briefs and decide who to contact.",
          tech: [],
        },
      ],
      also: "A reviewer decides which leads are worth pursuing.",
      sim: "This is a simulation with five made-up companies. Details of the real pipeline are kept generic on purpose.",
      hook: "How about 50 lookups a day stopped being manual work",
      big: "~50",
      cap: "manual lookups a day, automated",
      resultLabels: ["~50 a day", "One format", "Time back"],
    },
  },
  {
    slug: "subscription-payments-payouts",
    title: "Subscriptions & automated payouts",
    category: "Backend, APIs & Integrations",
    context: "Studyo.io, an education platform",
    year: "2026",
    role: "Backend Developer, part-time",
    teamType: "Team",
    imageUrl: "/case-studies/payments-payouts.svg",
    imageAlt: "Placeholder diagram: in-app purchases and subscriptions feeding a backend that sends payouts and reports to an analytics dashboard",
    imageIsPlaceholder: true,
    resultHeadline: "Payments in, payouts out, automated",
    summary:
      "My backend work at Studyo.io connects in-app purchases and subscriptions to automated Wise payouts and BigQuery reporting.",
    card: {
      problem: "Selling subscriptions and paying people out had to be reliable and could not be done by hand.",
      solution: "A purchase and subscription pipeline, automated payouts through the Wise API, and admin analytics.",
      result: "Payouts run automatically, and admins can see the numbers in their own analytics.",
    },
    problem:
      "A growing education platform needed to sell in-app purchases and subscriptions, pay out the people who earn on the platform, and give its admin team a clear view of the numbers. Doing this by hand does not scale, and mistakes with money are expensive.",
    solution:
      "I work on the backend that handles in-app purchases and subscriptions, sends payouts automatically through the Wise API, and feeds admin analytics in BigQuery.",
    results: [
      "In-app purchases and subscriptions handled by one pipeline.",
      "Payouts sent automatically through the Wise API instead of manual transfers.",
      "Admin analytics in BigQuery, so the team can answer its own questions.",
    ],
    technical: {
      stack: ["In-app purchases", "Subscriptions", "Wise API", "BigQuery"],
      howItsBuilt:
        "Purchase and subscription events are processed by the backend, payouts are created through the Wise API, and the resulting records feed admin reporting in BigQuery. Internal details are kept generic here on purpose.",
    },
    showcase: {
      tab: "Payments & payouts",
      sub: "Wise API · BigQuery",
      what: "Studyo.io, an education platform",
      meta: "2026 · backend developer, part-time",
      pitch:
        "I process purchases and subscriptions, automate payouts through Wise and send transaction records to BigQuery for admin reporting.",
      device: "panel",
      controlsTitle: "Buy something",
      controlsHint: "Pick a product to pay for it, then follow the money on the admin screen.",
      behindHint: "What the backend does with every purchase.",
      steps: [
        {
          title: "The purchase is checked and recorded",
          idle: "Waiting for a purchase.",
          note: "Purchase events are processed by the backend.",
          tech: ["In-app purchases"],
        },
        {
          title: "The subscription starts",
          idle: "No subscription yet.",
          note: "Subscriptions run through the same pipeline.",
          tech: ["Subscriptions"],
        },
        {
          title: "The payout is sent automatically through Wise",
          idle: "No payout yet.",
          note: "Payouts are created through the Wise API.",
          tech: ["Wise API"],
        },
        {
          title: "The numbers reach the admin's analytics",
          idle: "Nothing new yet.",
          note: "The resulting records feed admin reporting in BigQuery.",
          tech: ["BigQuery"],
        },
      ],
      also: "The demo shows a purchase, its payout and the corresponding reporting update using fictional amounts.",
      sim: "This is a simulation. Prices and the 70% payout share are sample numbers, not Studyo's.",
      hook: "How money comes in and goes out with no manual transfers",
      big: "In & out",
      cap: "payments in, payouts out, automated",
      resultLabels: ["One pipeline", "Automatic", "Self-serve"],
    },
  },
];

/** The words around the demos and the story teaser that are the same for every project. */
export const projectsCopy = {
  /** Accessible name of the row of project tabs. */
  tabsLabel: "Projects",
  behindTitle: "What happens behind it",
  teaserLabel: "The story behind it",
  teaserCta: "Read the story",
  minuteRead: "-minute read.",
  /** Shown only without JavaScript, above the list of stories. */
  storyListLabel: "Project stories",
};

/** The parts a story can have: the anchor and menu label of each, and how the teaser names it. */
export const storyParts = {
  top: { id: "s-top", label: "Overview" },
  problem: { id: "s-why", label: "The problem", inside: "the problem" },
  how: { id: "s-how", label: "How it works", inside: "how it works" },
  results: { id: "s-results", label: "Results", inside: "the results" },
  decisions: { id: "s-choices", label: "Decisions", inside: "the decisions and what they cost" },
  lessons: { id: "s-learned", label: "What I learned", inside: "what I learned" },
} as const;

export const insideCopy = { lead: "Inside: ", last: "and " };

/** The words on a story page that are the same for every project. */
export const storyCopy = {
  /** Where "Portfolio" and "Back to the portfolio" lead: the project tabs on the home page. */
  portfolioHref: "/#projects",
  backToPortfolio: "Back to the portfolio",
  inThisStory: "In this story",
  /** Accessible name of the menu of parts. */
  partsNavLabel: "Story sections",
  allStories: "All stories",
  crumbHome: "Portfolio",
  crumbHere: "Project story",
  tryDemo: "Try the demo",
  nextStoryLead: "Next story: ",
  tiles: {
    year: "project year",
    solo: "built on my own",
    team: "built as part of a team",
    steps: "steps from input to result",
    stack: "tools in the stack",
  },
  soloTag: "Solo build",
  teamTag: "Team project",
  problemBefore: "Before",
  problemBuilt: "What I built",
  howSub: "Each step in plain words, with the technology behind it.",
  /** The step-through in "How it works" (components/story/StoryFlow.tsx). */
  flow: {
    tryHint: "Pick a step, or play them in order.",
    play: "Play the steps",
    stepOf: (step: number, of: number) => `Step ${step} of ${of}`,
  },
  shotLabel: "The real app",
  shotTitle: "This one is live",
  choicesSub: "What I chose, and what each choice cost.",
  chose: "What I chose",
  cost: "What it cost",
  nextSteps: "Next steps",
  nextStory: "Next story",
  tryNamedDemo: (tab: string) => `Try the ${tab} demo`,
  /** The phone bar; `label` is its accessible name. */
  dock: { label: "Story", portfolio: "Portfolio", demo: "Try the demo", next: "Next story" },
  notFoundTitle: "Story not found",
};

/** Newest work first on the homepage. Story navigation retains chronological order. */
export const featuredProjects = [...projects].reverse();
