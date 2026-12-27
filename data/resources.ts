import beginners from "../assets/resources/beginners.jpg";
import genesis from "../assets/resources/genesis.jpg";
import methods from "../assets/resources/methods.jpg";
import worksheets from "../assets/resources/worksheets.jpg";
import memory from "../assets/resources/memory.jpg";
import plans from "../assets/resources/plans.jpg";
import christmas from "../assets/resources/christmas.jpg";
import groups from "../assets/resources/groups.jpg";
import journal from "../assets/resources/journal.jpg";
import atlas from "../assets/resources/atlas.jpg";
import anselm from "../assets/resources/anselm.jpg";
import bibleHub from "../assets/resources/bibleHub.jpg";
import commentaries from "../assets/resources/commentaries.jpg";
import enduringWord from "../assets/resources/enduringWord.jpg";
import bibleProject from "../assets/resources/bibleProject.jpg";
import step from "../assets/resources/step.jpg";

export const categories = ["All resources", "Study guides", "Printables", "External tools"] as const;
export type ResourceCategory = typeof categories[number];

export const resources = [
  {
    title: "Printable worksheets", category: "Printables", image: worksheets,
    description: "Download free fillable PDFs for personal or group study.",
    path: "/printable-bible-study-worksheets#printables", keywords: "pdf downloads"
  },
  {
    title: "BibleProject book guides", category: "External tools", image: bibleProject,
    description: "Explore the structure, themes and context of a book of the Bible.",
    path: "https://bibleproject.com/guides/", keywords: "bible project"
  },
  {
    title: "Study methods", category: "Study guides", image: methods,
    description: "Compare SOAP, inductive study and other ways to read a passage.",
    path: "/bible-study-methods/compare", keywords: "inductive soap"
  },
  {
    title: "Beginner guides", category: "Study guides", image: beginners,
    description: "Start a five-minute study of Mark with guided questions.",
    path: "/bible-study-for-beginners#practice", keywords: "mark beginner"
  },
  {
    title: "The Anselm Project", category: "External tools", image: anselm,
    description: "Explore the Bible, listen to Scripture or look up a word in the lexicon.",
    path: "https://www.anselm-project.com/", keywords: "audio hebrew greek"
  },
  {
    title: "Study by Bible book", category: "Study guides", image: genesis,
    description: "Choose a book and explore a passage with a worked example.",
    path: "/study-examples#bible-books", keywords: "genesis psalms"
  },
  {
    title: "Seasonal studies", category: "Study guides", image: christmas,
    description: "Explore Advent, Christmas, Holy Week and Easter with readings and memory verses.",
    path: "/study-examples#seasonal-studies", keywords: "advent christmas easter holy week"
  },
  {
    title: "Bible Hub passage", category: "External tools", image: bibleHub,
    description: "Look up a passage and compare translations side by side.",
    path: "https://biblehub.com/", keywords: "translations"
  },
  {
    title: "Scripture memorisation", category: "Study guides", image: memory,
    description: "Practise missing words, review verses or make memory cards.",
    path: "/study-examples#scripture-memory", keywords: "memory memorize"
  },
  {
    title: "Small groups and churches", category: "Printables", image: groups,
    description: "Find discussion questions, youth activities and leader guides.",
    path: "/study-examples#small-groups-and-churches", keywords: "printable worksheet church"
  },
  {
    title: "Bible Hub commentaries", category: "External tools", image: commentaries,
    description: "Compare how different commentators explain a verse.",
    path: "https://biblehub.com/commentaries/", keywords: "commentary"
  },
  {
    title: "Reading plans", category: "Study guides", image: plans,
    description: "Try seven days of readings with a question for each day.",
    path: "/bible-reading-plan-app#practice", keywords: "readings"
  },
  {
    title: "Journals and notes", category: "Study guides", image: journal,
    description: "Explore sample entries and ways to reflect on Scripture.",
    path: "/study-examples#journals-and-notes", keywords: "journal notes"
  },
  {
    title: "Enduring Word commentary", category: "External tools", image: enduringWord,
    description: "Choose a book and chapter for David Guzik’s commentary and practical applications.",
    path: "https://enduringword.com/commentary/", keywords: "commentaries"
  },
  {
    title: "STEP Bible", category: "External tools", image: step,
    description: "Study Hebrew and Greek words and find where else they appear in Scripture.",
    path: "https://www.stepbible.org/", keywords: "languages lexicon"
  },
  {
    title: "Anselm Project interactive atlas", category: "External tools", image: atlas,
    description: "Find biblical locations, trace journeys and measure distances on a relief map.",
    path: "https://www.anselm-project.com/atlas/", keywords: "maps geography places", featured: true
  },
] as const;

export type Resource = typeof resources[number];

export function resourceDomain(path: string) {
  return path.startsWith("/") ? "biblestudytutor.org" : path.split("/")[2].replace(/^www\./, "");
}

function normalise(value: string) {
  return value.toLowerCase().replace(/memoris/g, "memoriz").replace(/[^a-z0-9]+/g, " ").trim();
}

export function findResources(category: ResourceCategory, query: string) {
  const words = normalise(query).split(" ");
  return resources.filter(item => {
    if (category !== "All resources" && item.category !== category) return false;
    const text = normalise([item.title, item.description, item.category, item.keywords, resourceDomain(item.path)].join(" "));
    return words.every(word => text.includes(word));
  });
}
