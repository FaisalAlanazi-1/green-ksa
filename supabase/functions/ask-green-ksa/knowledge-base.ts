// Ask Green KSA - curated knowledge base.
// Every entry is taken from the published Green KSA pages. It is the ONLY
// source the chatbot may use. No chat history, user messages, survey answers,
// feedback or account data is ever added here.

export interface Passage {
  id: string;
  title: string;
  url: string;        // an existing page or section of the website
  text: string;       // short passage from the page
  summary: string;    // one-line answer used in retrieval-only mode
  keywords: string[]; // extra words that help retrieval
}

export const KNOWLEDGE_BASE: Passage[] = [
  {
    id: "home-sustainability",
    title: "Sustainability in Saudi Arabia",
    url: "index.html#about-green-ksa",
    text: "Sustainability means meeting our needs today without harming the needs of future generations. In Saudi Arabia, people, schools, and companies are working together to use resources wisely and keep the environment clean.",
    summary: "Sustainability means meeting our needs today without harming future generations; in Saudi Arabia people, schools and companies work together to use resources wisely and keep the environment clean.",
    keywords: ["sustainability", "sustainable", "meaning", "definition", "future", "generations", "resources", "environment", "clean", "green", "ksa"],
  },
  {
    id: "home-natural-resources",
    title: "Why Protect Natural Resources?",
    url: "index.html#about-green-ksa",
    text: "Water, land, plants, and animals are very valuable, especially in a desert country. When we protect them, we keep the air clean, save water for the future, and help wildlife survive. Small daily actions, like saving water and recycling, can make a big difference when everyone takes part.",
    summary: "Water, land, plants and animals are very valuable in a desert country; protecting them keeps the air clean, saves water for the future and helps wildlife survive. Small daily actions like saving water and recycling make a big difference.",
    keywords: ["protect", "natural", "resources", "why", "water", "land", "plants", "animals", "air", "wildlife", "daily", "actions", "important"],
  },
  {
    id: "home-vision-2030",
    title: "Vision 2030 and the Saudi Green Initiative",
    url: "index.html#vision-2030",
    text: "Saudi Vision 2030 is the national plan for the future of the Kingdom. One of its goals is a healthy and sustainable environment. The Saudi Green Initiative supports this goal. It works on planting trees, protecting land and sea areas, reducing pollution, and using more clean energy.",
    summary: "Saudi Vision 2030 is the national plan for the Kingdom's future, and one goal is a healthy, sustainable environment. The Saudi Green Initiative supports it by planting trees, protecting land and sea areas, reducing pollution and using more clean energy.",
    keywords: ["vision", "2030", "saudi", "green", "initiative", "sgi", "national", "plan", "kingdom", "goal", "goals", "pollution", "clean", "energy", "trees"],
  },
  {
    id: "tip-save-water",
    title: "Tip 1: Save Water",
    url: "initiatives.html#tips",
    text: "Turn off the tap while brushing your teeth and fix any leaks quickly.",
    summary: "Save water: turn off the tap while brushing your teeth and fix any leaks quickly.",
    keywords: ["water", "conservation", "conserve", "save", "saving", "tap", "leak", "leaks", "brushing", "teeth"],
  },
  {
    id: "tip-save-energy",
    title: "Tip 2: Save Energy",
    url: "initiatives.html#tips",
    text: "Switch off lights and devices when you leave the room. Set the AC to a moderate temperature.",
    summary: "Save energy: switch off lights and devices when you leave the room and set the AC to a moderate temperature.",
    keywords: ["energy", "electricity", "save", "saving", "lights", "devices", "ac", "air", "conditioning", "temperature", "power"],
  },
  {
    id: "tip-recycle",
    title: "Tip 3: Recycle",
    url: "initiatives.html#tips",
    text: "Separate paper, plastic, and cans. Use a reusable bag when shopping.",
    summary: "Recycle: separate paper, plastic and cans, and use a reusable bag when shopping.",
    keywords: ["recycle", "recycling", "waste", "paper", "plastic", "cans", "reusable", "bag", "shopping", "sort", "trash"],
  },
  {
    id: "tip-protect-wildlife",
    title: "Tip 4: Protect Wildlife",
    url: "initiatives.html#tips",
    text: "Do not hunt or feed wild animals, and leave no trash in nature.",
    summary: "Protect wildlife: do not hunt or feed wild animals, and leave no trash in nature.",
    keywords: ["wildlife", "animals", "hunt", "hunting", "feed", "nature", "trash", "protect"],
  },
  {
    id: "tip-plant-trees",
    title: "Tip 5: Plant Trees",
    url: "initiatives.html#tips",
    text: "Plant local trees that need little water, like the Ghaf and Sidr trees.",
    summary: "Plant trees: choose local trees that need little water, like the Ghaf and Sidr trees.",
    keywords: ["plant", "planting", "tree", "trees", "ghaf", "sidr", "local", "native", "water", "conservation", "greening"],
  },
  {
    id: "tip-renewable-energy",
    title: "Tip 6: Use Renewable Energy",
    url: "initiatives.html#tips",
    text: "Learn about solar energy and support clean energy at home and school.",
    summary: "Use renewable energy: learn about solar energy and support clean energy at home and school.",
    keywords: ["renewable", "solar", "clean", "energy", "sun", "home", "school"],
  },
  {
    id: "horizon-overview",
    title: "Saudi Green Horizons",
    url: "initiatives.html#horizons",
    text: "Saudi Arabia has many different environments. Each one needs care and protection. The website describes four horizons: the Marine Horizon, the Desert Horizon, the Mountain Horizon and the Urban Horizon.",
    summary: "Saudi Arabia has many different environments that each need care and protection. Green KSA describes four Green Horizons: Marine, Desert, Mountain and Urban.",
    keywords: ["horizons", "horizon", "environments", "initiatives", "list", "all", "four", "marine", "desert", "mountain", "urban"],
  },
  {
    id: "horizon-marine",
    title: "The Marine Horizon",
    url: "initiatives.html#marine",
    text: "The Red Sea and the Arabian Gulf are home to coral reefs, fish, turtles, and mangrove trees. National initiatives help protect these areas by creating protected zones, planting mangroves, and reducing pollution in the sea.",
    summary: "The Marine Horizon covers the Red Sea and the Arabian Gulf, home to coral reefs, fish, turtles and mangroves. Initiatives create protected zones, plant mangroves and reduce pollution in the sea.",
    keywords: ["marine", "sea", "red", "arabian", "gulf", "coral", "reef", "reefs", "fish", "turtles", "mangrove", "mangroves", "ocean", "coast", "pollution", "water"],
  },
  {
    id: "horizon-desert",
    title: "The Desert Horizon",
    url: "initiatives.html#desert",
    text: "Deserts cover most of Saudi Arabia. They have special plants and animals, like the Arabian oryx. National initiatives fight desertification by planting native trees and bringing back wildlife to nature reserves.",
    summary: "The Desert Horizon: deserts cover most of Saudi Arabia and have special plants and animals like the Arabian oryx. Initiatives fight desertification by planting native trees and bringing wildlife back to nature reserves.",
    keywords: ["desert", "deserts", "sand", "dunes", "oryx", "desertification", "native", "trees", "reserves", "nature", "wildlife", "animals"],
  },
  {
    id: "horizon-mountain",
    title: "The Mountain Horizon",
    url: "initiatives.html#mountain",
    text: "The mountains in the south-west, such as in Asir and Al-Baha, have cooler weather, forests, and rich plant life. Initiatives protect these forests, plant juniper trees, and support eco-friendly tourism.",
    summary: "The Mountain Horizon: the south-west mountains such as Asir and Al-Baha have cooler weather, forests and rich plant life. Initiatives protect the forests, plant juniper trees and support eco-friendly tourism.",
    keywords: ["mountain", "mountains", "asir", "baha", "al-baha", "forest", "forests", "juniper", "tourism", "eco", "ecotourism", "south", "west", "video"],
  },
  {
    id: "horizon-urban",
    title: "The Urban Horizon",
    url: "initiatives.html#urban",
    text: "Cities are where most people live. Projects like green parks, tree-lined streets, public transport, and recycling programs help make cities cleaner, cooler, and healthier for everyone.",
    summary: "The Urban Horizon: green parks, tree-lined streets, public transport and recycling programs help make cities cleaner, cooler and healthier for everyone.",
    keywords: ["urban", "city", "cities", "parks", "park", "streets", "public", "transport", "transportation", "recycling", "programs", "healthier"],
  },
  {
    id: "survey",
    title: "Environmental Awareness Survey",
    url: "survey.html",
    text: "Registered users can take the Environmental Awareness Survey after signing in. It asks which environmental topics interest them, which sustainable practices they already follow, how often they recycle, how well they know the Saudi Green Initiative, and for written feedback.",
    summary: "After signing in, registered users can take the Environmental Awareness Survey about the topics that interest them, the sustainable practices they follow, how often they recycle, how well they know the Saudi Green Initiative, plus written feedback.",
    keywords: ["survey", "questionnaire", "questions", "take", "awareness", "topics", "practices", "answers"],
  },
  {
    id: "account",
    title: "Sign Up and Sign In",
    url: "signup.html",
    text: "Visitors create an account on the Sign Up page with their name, date of birth, gender, academic level, college, home city, environmental interests, an email address, a username, a password with at least 8 characters, one number and one uppercase letter, and a CAPTCHA. After registering they go to the Sign In page, where they sign in with their username or email and their password.",
    summary: "Create an account on the Sign Up page with your details, an email, a username, a password (at least 8 characters with a number and an uppercase letter) and the CAPTCHA. Then sign in with your username or email and your password.",
    keywords: ["sign", "signup", "register", "registration", "account", "create", "login", "log", "signin", "username", "email", "mail", "password", "captcha", "join"],
  },
  {
    id: "ratings",
    title: "Ratings & Feedback",
    url: "feedback.html",
    text: "The Ratings & Feedback page shows every rating from 1 to 5 stars and every comment that visitors have shared, with the average rating. Signed-in users can add their own rating and comment.",
    summary: "The Ratings & Feedback page lists all 1-5 star ratings and comments with the average rating; signed-in users can add their own.",
    keywords: ["rating", "ratings", "rate", "stars", "feedback", "comment", "comments", "review", "reviews", "opinion"],
  },
  {
    id: "about",
    title: "About Us",
    url: "about.html",
    text: "Green KSA was developed by a team of three Information Systems students at Imam Mohammad Ibn Saud Islamic University for the IS337 Application Development course. The About Us page presents each developer in a slideshow.",
    summary: "Green KSA was built by three Information Systems students at Imam Mohammad Ibn Saud Islamic University for the IS337 course; the About Us page shows each developer in a slideshow.",
    keywords: ["about", "team", "developers", "developer", "students", "who", "made", "built", "university", "imam", "course", "is337"],
  },
];

export function findPassage(id: string): Passage | undefined {
  return KNOWLEDGE_BASE.find((p) => p.id === id);
}
