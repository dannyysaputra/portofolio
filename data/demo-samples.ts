// Sample data for the project demos. None of it is real client data;
// every demo says so in its simulation line (see `showcase.sim`).

export type Recipe = { name: string; about: string; needs: string[] };
export type Cv = { name: string; about: string; skills: string[] };
export type Product = { name: string; cents: number; subscription: boolean };

// Kasep
export const INGREDIENTS: { key: string; name: string }[] = [
  { key: "egg", name: "Egg" },
  { key: "rice", name: "Rice" },
  { key: "tempe", name: "Tempe" },
  { key: "tofu", name: "Tofu" },
  { key: "chicken", name: "Chicken" },
  { key: "kangkung", name: "Kangkung" },
  { key: "carrot", name: "Carrot" },
  { key: "potato", name: "Potato" },
  { key: "tomato", name: "Tomato" },
  { key: "chili", name: "Chili" },
  { key: "garlic", name: "Garlic" },
  { key: "shallot", name: "Shallot" },
];

/** `needs` holds ingredient keys. */
export const RECIPES: Recipe[] = [
  { name: "Nasi goreng", about: "Fried rice with egg, shallot and chili", needs: ["rice", "egg", "shallot", "chili", "garlic"] },
  { name: "Telur dadar", about: "Omelette with shallot and chili", needs: ["egg", "shallot", "chili"] },
  { name: "Tumis kangkung", about: "Stir-fried water spinach with garlic", needs: ["kangkung", "garlic", "chili"] },
  { name: "Tempe orek", about: "Sweet and spicy fried tempe", needs: ["tempe", "shallot", "garlic", "chili"] },
  { name: "Sayur sop", about: "Clear chicken and vegetable soup", needs: ["chicken", "carrot", "potato", "garlic"] },
  { name: "Tahu telur", about: "Tofu omelette", needs: ["tofu", "egg", "garlic"] },
  { name: "Ayam goreng", about: "Fried chicken with garlic and shallot", needs: ["chicken", "garlic", "shallot"] },
  { name: "Sambal tomat", about: "Tomato and chili relish", needs: ["tomato", "chili", "shallot"] },
  { name: "Perkedel kentang", about: "Potato fritters", needs: ["potato", "egg", "shallot"] },
];

/** What is on the board when the demo opens. */
export const DEFAULT_BOARD: string[] = ["egg", "rice", "shallot", "chili"];

/** Every line the Kasep demo shows besides the sample data above. */
export const kasepCopy = {
  status: { camera: "Camera", busy: "Scanning", done: "Recipes" },
  button: { camera: "Take photo", busy: "Looking...", done: "Retake photo" },
  boardFull: "The board fits six. Take one off first.",
  boardEmpty: "The board is empty. Pick an ingredient.",
  sending: "Sending the photo...",
  received: "Photo received.",
  looking: "Looking at the photo...",
  found: (names: string[]) => `Found ${names.length}: ${names.join(", ")}`,
  matching: "Matching recipes...",
  matched: (count: number) => `${count} ${count === 1 ? "recipe" : "recipes"} matched.`,
  noMatch: "No recipe uses two or more of these yet.",
  resultsTitle: "You can cook",
  uses: (count: number) => `Uses ${count} of your ingredients`,
  stillNeeds: (names: string[]) => `Still needs ${names.join(", ")}`,
  emptyTitle: "Nothing to cook yet",
  emptyHeading: "Try another mix",
  emptyAdvice: "Add egg, garlic or shallot. Most recipes here use one of them.",
  rawLabel: "See what the app receives",
};

// Arabicara
export const WORDS: { ar: string; latin: string; meaning: string }[] = [
  { ar: "كتاب", latin: "kitab", meaning: "book" },
  { ar: "ماء", latin: "ma'", meaning: "water" },
  { ar: "بيت", latin: "bayt", meaning: "house" },
  { ar: "مدرسة", latin: "madrasa", meaning: "school" },
  { ar: "شمس", latin: "shams", meaning: "sun" },
  { ar: "قلم", latin: "qalam", meaning: "pen" },
];

/** Every line the Arabicara demo shows besides the sample words above. */
export const arabicaraCopy = {
  status: { lesson: "Lesson", fresh: "New word", playing: "Playing" },
  playAgain: "Play again",
  noAudio: "No audio yet.",
  saving: (latin: string) => `Saving "${latin}"...`,
  saved: (latin: string, meaning: string) => `Saved: ${latin} (${meaning}).`,
  generating: "Generating the audio...",
  ready: "Audio ready. Nobody had to record it.",
  storing: "Storing the file...",
  stored: "Stored. The app can play it now.",
  library: (made: number, total: number) => `Words with audio in this sample: ${made} of ${total}`,
  silent: "No Arabic voice on this device, so this preview is silent.",
};

// AI Screening
export const REQUIREMENTS: string[] = ["Python", "REST APIs", "PostgreSQL", "Docker", "Cloud deployment", "Testing"];

export const DEFAULT_REQUIREMENTS: string[] = ["Python", "REST APIs", "PostgreSQL", "Docker"];

export const CVS: Cv[] = [
  {
    name: "Candidate A",
    about: "Four years of backend work at a logistics startup.",
    skills: ["Python", "REST APIs", "PostgreSQL", "Docker", "Testing"],
  },
  { name: "Candidate B", about: "Two years as a data analyst, moving into backend.", skills: ["Python", "PostgreSQL"] },
  {
    name: "Candidate C",
    about: "Five years of frontend work with some cloud projects.",
    skills: ["REST APIs", "Cloud deployment", "Testing"],
  },
];

/** Every line the AI Screening demo shows besides the sample CVs above. */
export const screeningCopy = {
  job: "Backend Engineer",
  status: {
    idle: (count: number) => `${count} CVs waiting`,
    busy: "Screening",
    done: "Ranked",
  },
  button: {
    idle: (count: number) => `Screen ${count} CVs`,
    busy: "Screening...",
    done: "Screen again",
  },
  /** What a CV shows in place of a score before it has one. */
  noScore: "–",
  needs: (skill: string) => `needs ${skill}`,
  noRequirements: "Switch on at least one requirement.",
  reading: (count: number) => `Reading ${count} CVs...`,
  read: (count: number) => `${count} CVs read.`,
  checking: (count: number) => `Checking ${count} ${count === 1 ? "requirement" : "requirements"}...`,
  compared: (skills: string[]) => `Compared against: ${skills.join(", ")}.`,
  ranking: "Ranking the candidates...",
  bestFit: (name: string, score: number) => `Best fit: ${name} at ${score}%.`,
  rawLabel: "See what the platform receives",
};

// Lead discovery
export const COMPANIES: { name: string; does: string; note: string }[] = [
  {
    name: "Coffee roaster",
    does: "Roasts coffee and sells beans online and to cafes.",
    note: "Takes orders by chat and answers slowly at busy hours.",
  },
  {
    name: "Dental clinic group",
    does: "Runs three clinics with booking by phone and chat.",
    note: "Sends appointment reminders by hand.",
  },
  {
    name: "Same-day courier",
    does: "Delivers parcels inside the city for online shops.",
    note: "Types delivery updates to customers manually.",
  },
  {
    name: "Tutoring centre",
    does: "Runs after-school classes for high-school students.",
    note: "Keeps schedules and invoices in spreadsheets.",
  },
  {
    name: "Batik workshop",
    does: "Makes handmade batik and sells it to retailers.",
    note: "Small team that sells mostly offline.",
  },
];

/** Every line the Lead discovery demo shows besides the sample companies above. */
export const leadsCopy = {
  title: "Research briefs",
  status: {
    idle: (count: number) => `${count} to look up`,
    progress: (done: number, total: number) => `${done} of ${total} done`,
  },
  /** What each company in the list says about itself. */
  company: {
    waiting: "Waiting",
    reading: "Reading...",
    done: "Done",
    out: "Left out",
  },
  button: {
    idle: "Run research",
    busy: "Researching...",
    done: "Run again",
  },
  blank: "No briefs yet. Run the research to fill this list.",
  noCompanies: "Keep at least one company in.",
  collecting: "Collecting the list...",
  collected: (count: number) => `${count} ${count === 1 ? "company" : "companies"} collected.`,
  readingAbout: (name: string) => `Reading about: ${name}`,
  writing: (n: number, total: number) => `Writing brief ${n} of ${total}...`,
  gathered: (count: number) => `Public information gathered for ${count}.`,
  written: (count: number) => `${count} ${count === 1 ? "brief" : "briefs"} written in the same format.`,
  yourTurn: "Your turn: mark each brief as contact or skip.",
  whatTheyDo: "What they do",
  worthKnowing: "Worth knowing",
  contact: "Contact",
  skip: "Skip",
  reviewed: (count: number, total: number) => `${count} of ${total} reviewed.`,
  allReviewed: (total: number, contact: number, skipped: number) =>
    `All ${total} reviewed: ${contact} to contact, ${skipped} skipped.`,
};

// Payments. Money is integer cents.
export const PRODUCTS: Product[] = [
  { name: "Monthly subscription", cents: 1200, subscription: true },
  { name: "Yearly subscription", cents: 9600, subscription: true },
  { name: "Lesson pack", cents: 3000, subscription: false },
];

export const PAYOUT_SHARE_PERCENT = 70;

/** Every line the Payments demo shows besides the products above. Prices arrive already written out ("$12"). */
export const paymentsCopy = {
  title: "Admin",
  status: { idle: "Up to date", busy: "Receiving" },
  renews: "Renews on its own",
  oneTime: "One-time purchase",
  tiles: ["Purchases", "Active subscriptions", "Paid out automatically"],
  clear: "Clear the ledger",
  note: `Sample prices. In this sample ${PAYOUT_SHARE_PERCENT}% of each purchase is paid out.`,
  /** The lines on the admin screen's ledger. */
  ledger: {
    purchase: (name: string) => `Purchase: ${name}`,
    subscription: "Subscription started",
    active: "Active",
    payout: "Payout sent through Wise",
  },
  checking: (name: string) => `Checking the payment for: ${name}`,
  recorded: (name: string, price: string) => `Recorded: ${name}, ${price}.`,
  checkingSub: "Checking the subscription...",
  subActive: "Active. It will renew on its own.",
  noSub: "One-time purchase, so there is nothing to start.",
  paying: "Creating the payout through Wise...",
  paid: (amount: string) => `${amount} sent. No manual transfer.`,
  updating: "Updating the admin numbers...",
  updated: "The admin screen shows the new totals.",
};
