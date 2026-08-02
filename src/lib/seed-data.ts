/**
 * Seed content for Verbatim.
 *
 * Posts are listed newest-first; the seeder derives timestamps from position so
 * the timeline always looks freshly lived-in, whenever the database is created.
 */

export type SeedUser = {
  handle: string;
  name: string;
  bio: string;
  location?: string;
  website?: string;
  pronouns?: string;
  verified?: boolean;
};

export const SEED_USERS: SeedUser[] = [
  {
    handle: "mira_okonkwo",
    name: "Mira Okonkwo",
    bio: "Typographer. I set other people's words for a living and mostly resist the urge to edit them.",
    location: "Lagos",
    website: "https://okonkwo.type",
    pronouns: "she/her",
    verified: true,
  },
  {
    handle: "quietcode",
    name: "Yuki Tanabe",
    bio: "Compiler engineer. Fond of small languages and long walks through generated assembly.",
    location: "Kyoto",
    pronouns: "they/them",
    verified: true,
  },
  {
    handle: "june_park",
    name: "June Park",
    bio: "Poet, editor, chronic re-reader. Currently arguing with a stanza that started it.",
    location: "Seoul",
    website: "https://junepark.ink",
    pronouns: "she/her",
  },
  {
    handle: "tomas_bley",
    name: "Tomás Bley",
    bio: "Urbanist. Cities are arguments made of concrete, and most of them are badly worded.",
    location: "Bogotá",
    pronouns: "he/him",
    verified: true,
  },
  {
    handle: "saraswati",
    name: "Saraswati Rao",
    bio: "Climate scientist. Ocean heat content, mostly. I will show you the graph.",
    location: "Chennai",
    website: "https://oceanheat.report",
    pronouns: "she/her",
    verified: true,
  },
  {
    handle: "nkechi",
    name: "Nkechi Adeyemi",
    bio: "Cook. Recipes are just opinions with measurements attached.",
    location: "Accra",
    pronouns: "she/her",
  },
  {
    handle: "felixwrites",
    name: "Felix Ntumba",
    bio: "Novelist, three books in, still can't write a first sentence without lying down afterwards.",
    location: "Kinshasa",
    website: "https://ntumba.works",
    pronouns: "he/him",
    verified: true,
  },
  {
    handle: "clara_wu",
    name: "Clara Wu",
    bio: "Product designer. I make things smaller until they work.",
    location: "Taipei",
    pronouns: "she/her",
  },
  {
    handle: "old_maps",
    name: "Inês Duarte",
    bio: "Archivist. I look after maps of places that have since changed their minds.",
    location: "Lisbon",
    pronouns: "she/her",
  },
  {
    handle: "rory_mac",
    name: "Rory MacLeod",
    bio: "Luthier. Spruce, maple, patience. Twenty-two years and I still flinch at the first cut.",
    location: "Isle of Skye",
    pronouns: "he/him",
  },
  {
    handle: "hbernal",
    name: "Hugo Bernal",
    bio: "Astronomer. Currently pointing very expensive glass at very old light.",
    location: "La Serena",
    website: "https://bernal.observer",
    pronouns: "he/him",
    verified: true,
  },
  {
    handle: "margit",
    name: "Margit Halvorsen",
    bio: "Translator, Norwegian ↔ English. The gap between two languages is where I live.",
    location: "Bergen",
    pronouns: "she/her",
  },
  {
    handle: "jpx",
    name: "Jonah Price",
    bio: "Indie game developer. Shipping something small and strange, slowly.",
    location: "Bristol",
    website: "https://jonahprice.games",
    pronouns: "he/him",
  },
  {
    handle: "leilani_k",
    name: "Leilani Kahale",
    bio: "Marine biologist. Reef restoration. Salt in everything I own.",
    location: "Hilo",
    pronouns: "she/her",
    verified: true,
  },
  {
    handle: "samir_dey",
    name: "Samir Dey",
    bio: "Economist. Housing, labour, and the numbers people quote without reading.",
    location: "Mumbai",
    pronouns: "he/him",
  },
  {
    handle: "wren",
    name: "Wren Ashby",
    bio: "Bookbinder. I repair things that were meant to last and mostly did.",
    location: "Edinburgh",
    pronouns: "they/them",
  },
  {
    handle: "astrid_l",
    name: "Astrid Lindqvist",
    bio: "Architect. Obsessed with stairs, daylight, and the cost of both.",
    location: "Gothenburg",
    pronouns: "she/her",
  },
  {
    handle: "cass_bee",
    name: "Cass Beaumont",
    bio: "Beekeeper and occasional pest to agronomists. Forty hives, one bad knee.",
    location: "Périgord",
    pronouns: "she/her",
  },
  {
    handle: "theo_ruiz",
    name: "Theo Ruiz",
    bio: "Pianist. Mostly jazz, occasionally something with a time signature you'd recognise.",
    location: "New Orleans",
    website: "https://theoruiz.live",
    pronouns: "he/him",
  },
  {
    handle: "nadia_v",
    name: "Nadia Volkova",
    bio: "Mathematician. Combinatorics. I count things that refuse to be counted.",
    location: "Tbilisi",
    pronouns: "she/her",
    verified: true,
  },
  {
    handle: "dev_halloran",
    name: "Dev Halloran",
    bio: "Backend engineer. Databases, queues, and the long tail of things that fail at 3am.",
    location: "Dublin",
    pronouns: "he/him",
  },
  {
    handle: "anab",
    name: "Anab Farah",
    bio: "Documentary work. I take notes far more often than photographs.",
    location: "Nairobi",
    pronouns: "she/her",
  },
];

/** A reply, which may itself carry the responses it provoked. */
export type SeedReply = {
  by: string;
  body: string;
  replies?: { by: string; body: string }[];
};

export type SeedPost = {
  by: string;
  body: string;
  replies?: SeedReply[];
  quotedBy?: { by: string; body: string };
  /** Rough engagement weight, 0–1. Drives likes, reposts and bookmarks. */
  heat?: number;
  /** Attaches a poll. `hours` is how long it runs from the moment it was posted. */
  poll?: { options: string[]; hours: number };
  /** Pins the post to the author's profile. */
  pinned?: boolean;
  /** A previous wording, so the edit history has something honest in it. */
  wasEdited?: string;
};

export const SEED_POSTS: SeedPost[] = [
  {
    by: "mira_okonkwo",
    heat: 0.81,
    body: "Settle something for me. When a body of text has to work at 14px on a bad screen, which knob do you reach for first? #typography",
    poll: { options: ["Line height", "Letter spacing", "A different typeface", "Larger size"], hours: 36 },
    replies: [
      {
        by: "clara_wu",
        body: "Line height, every time. Nobody has ever complained that a paragraph breathed too much.",
      },
      {
        by: "quietcode",
        body: "Size, and then I lose the argument with whoever owns the layout.",
      },
    ],
  },
  {
    by: "tomas_bley",
    heat: 0.74,
    body: "A city has one afternoon of budget left and one street to spend it on. Where does it go? #cities",
    poll: { options: ["Wider pavement", "Shade trees", "A bench every 60m", "Slower traffic"], hours: 20 },
    replies: [
      {
        by: "saraswati",
        body: "Trees. They are the only one of these that gets better every year instead of worse.",
      },
    ],
  },
  {
    by: "quietcode",
    heat: 0.69,
    body: "Poll, and I will take the result seriously: what actually makes an error message good? #craft",
    poll: { options: ["It says what broke", "It says what to do next", "It shows the input", "It is short"], hours: 8 },
  },
  {
    by: "mira_okonkwo",
    heat: 0.95,
    pinned: true,
    wasEdited:
      "Kerning is not decoration. It is the difference between a word you read and a word you decode. Every millisecond you save a reader is a millisecond they don't spend on the letters. #typography",
    body: "Kerning is not decoration. It is the difference between a word you read and a word you decode. Every millisecond you save a reader is a millisecond they spend on the argument instead of the letters. #typography",
    replies: [
      {
        by: "june_park",
        body: "This is exactly what I try to explain to editors who think line spacing is a taste question. It's a comprehension question.",
      },
      {
        by: "clara_wu",
        body: "I've started running readability as a design review criterion, not a QA one. Changed the whole conversation.",
        replies: [
          {
            by: "jpx",
            body: "How do you actually measure it in review? Ours turns into three people squinting at a screen and disagreeing.",
          },
          {
            by: "clara_wu",
            body: "@jpx read the copy out loud at the real size on the real device. If anyone stumbles, that's the finding. No instrument needed.",
          },
        ],
      },
      {
        by: "mira_okonkwo",
        body: "@clara_wu that reframing is the whole game. Nobody argues with comprehension. Everybody argues with taste.",
      },
    ],
    quotedBy: {
      by: "felixwrites",
      body: "The same is true of sentences. A clause in the wrong place costs the reader a second, and you only get so many seconds before they leave.",
    },
  },
  {
    by: "saraswati",
    heat: 0.92,
    body: "Ocean heat content hit another record this quarter. Everyone reports the surface temperature because it's the number that makes headlines, but the ocean is where roughly 90% of the extra energy actually goes. The surface is the symptom. #climate",
    replies: [
      {
        by: "leilani_k",
        body: "We see it as bleaching thresholds arriving three weeks earlier than the models had them, year after year. The reefs are keeping better records than we are.",
      },
      {
        by: "samir_dey",
        body: "Genuine question: is there a single number that captures this well enough for policy? Or is that the wrong ask?",
        replies: [
          {
            by: "nadia_v",
            body: "Any single number is a projection, and projections lose a dimension by definition. The question is which dimension you can afford to lose.",
          },
          {
            by: "samir_dey",
            body: "@nadia_v that's the clearest statement of my entire job I've read this year.",
          },
        ],
      },
      {
        by: "saraswati",
        body: "@samir_dey Zettajoules of ocean heat uptake. It's unglamorous and nobody has intuition for it, which is precisely why it doesn't get quoted.",
      },
    ],
  },
  {
    by: "quietcode",
    heat: 0.88,
    body: "Spent four days making the compiler 8% faster. Spent one hour deleting a feature nobody used and got 30%. The lesson keeps arriving and I keep needing it. #compilers",
    replies: [
      {
        by: "dev_halloran",
        body: "Every performance win I've had this year has been a deletion. Every single one.",
      },
      {
        by: "jpx",
        body: "Gamedev version of this: the fastest draw call is the one you don't issue.",
      },
    ],
  },
  {
    by: "june_park",
    heat: 0.86,
    body: "A poem is finished when removing one more word makes it worse instead of better. Most of my drafts are just me finding out which word that is, one deletion at a time. #writing",
    replies: [
      {
        by: "margit",
        body: "Translation has the cruel version of this: you find the word that can't be removed, and then discover the other language doesn't have it.",
      },
      { by: "felixwrites", body: "Three hundred pages and I'm still doing this by feel." },
    ],
  },
  {
    by: "tomas_bley",
    heat: 0.9,
    body: "The cheapest transit improvement any city can make is a bench. Not a shelter, not an app, not a screen counting down. A bench. People will wait eleven minutes for a bus if they can sit, and four if they can't. #urbanism",
    replies: [
      {
        by: "astrid_l",
        body: "Add shade and it's fourteen. We measured it on a project in Málaga and the client refused to believe the number.",
        replies: [
          {
            by: "tomas_bley",
            body: "Did they believe it after it was built?",
          },
          {
            by: "astrid_l",
            body: "@tomas_bley they took credit for it. Which is the correct outcome, if not the honest one.",
          },
        ],
      },
      {
        by: "anab",
        body: "Half the photographs I've taken of good streets have a bench in them. I only noticed after someone pointed it out.",
      },
      {
        by: "tomas_bley",
        body: "@astrid_l shade is the other one. Both are cheap, both are boring, both work. That combination is apparently unfundable.",
      },
    ],
    quotedBy: {
      by: "samir_dey",
      body: "The economics here are almost embarrassing. A bench costs less than one month of the consultancy fee for the app that tells you the bus is late.",
    },
  },
  {
    by: "wren",
    heat: 0.78,
    body: "Rebound a 1911 field notebook today. The original binder had signed the inside of the spine, where nobody would look for a century. I signed under it. That's the whole job, really. #bookbinding",
    replies: [
      {
        by: "old_maps",
        body: "We find these constantly. Pencil marks on the back of mounts, initials on the reverse of maps. An entire hidden correspondence between people who never met.",
      },
      { by: "rory_mac", body: "Luthiers do it inside the body. Same instinct exactly." },
    ],
  },
  {
    by: "nkechi",
    heat: 0.82,
    body: "Salt at the start seasons the food. Salt at the end seasons your tongue. They are not the same ingredient doing the same job, and most recipes never tell you which one they mean. #cooking",
    replies: [
      {
        by: "theo_ruiz",
        body: "This is the same note played at the beginning versus the end of a phrase. Identical pitch, completely different meaning.",
      },
      {
        by: "nkechi",
        body: "@theo_ruiz yes — timing is an ingredient. Nobody puts it on the list.",
      },
    ],
  },
  {
    by: "hbernal",
    heat: 0.87,
    body: "Nine hours of observation last night and the useful part was forty minutes when the seeing settled. The rest was the sky deciding. There is no version of this job where you get to be impatient. #astronomy",
    replies: [
      {
        by: "cass_bee",
        body: "Beekeeping is the same. You open the hive when the bees are ready, not when you are.",
      },
      {
        by: "nadia_v",
        body: "Mathematics too, though we pretend otherwise because our sky is indoors.",
      },
    ],
  },
  {
    by: "clara_wu",
    heat: 0.84,
    body: "Every interface has a real user and an imagined one. The imagined user reads labels, has a full battery, and is not being interrupted. Design for the other one. #design",
    replies: [
      {
        by: "mira_okonkwo",
        body: "The imagined user also has perfect eyesight and a calibrated monitor. I've never met them.",
      },
      {
        by: "jpx",
        body: "Playtesting taught me this hard. The real player is holding a controller wrong and talking to someone.",
      },
    ],
  },
  {
    by: "nadia_v",
    heat: 0.8,
    body: "A proof isn't finished when it's correct. It's finished when the next person can see why it had to be true. Those are separated by months of work that no journal measures. #mathematics",
    replies: [
      {
        by: "quietcode",
        body: "Type systems have this exactly. The checker is satisfied long before a human is.",
      },
    ],
  },
  {
    by: "old_maps",
    heat: 0.83,
    body: "Catalogued a 1743 harbour chart with a coastline that no longer exists. The surveyor drew a note in the margin: “as of this season.” He knew. Everyone who works with a shoreline knows. #cartography",
    replies: [
      {
        by: "leilani_k",
        body: "“As of this season” should be printed on every coastal map produced today.",
      },
      {
        by: "saraswati",
        body: "We put confidence intervals on it now and call that progress. He said it in four words.",
      },
    ],
    quotedBy: {
      by: "tomas_bley",
      body: "Cities need this caveat too. Every master plan is “as of this season” and none of them admit it.",
    },
  },
  {
    by: "dev_halloran",
    heat: 0.79,
    body: "Postmortem finding: the outage wasn't caused by the retry logic. It was caused by every service having correct retry logic simultaneously. Individually reasonable, collectively a stampede. #engineering",
    replies: [
      {
        by: "quietcode",
        body: "Correctness composes badly more often than we admit.",
      },
      {
        by: "samir_dey",
        body: "This is a coordination failure in the precise economic sense. Everyone optimising locally, everyone worse off.",
      },
      {
        by: "dev_halloran",
        body: "@samir_dey jitter is basically a market maker for retries and I will not be taking questions.",
        replies: [
          {
            by: "quietcode",
            body: "The uncomfortable part is that the fix is to make every service slightly worse on purpose.",
          },
          {
            by: "dev_halloran",
            body: "@quietcode locally worse, globally survivable. That trade is most of operations.",
          },
        ],
      },
    ],
  },
  {
    by: "margit",
    heat: 0.76,
    body: "Norwegian has a word for the specific quiet after heavy snow. English makes you use six words and a mood. Translation is mostly deciding which loss the reader can afford. #translation",
    replies: [
      {
        by: "june_park",
        body: "“Which loss the reader can afford” is the best description of the job I've read.",
      },
      { by: "felixwrites", body: "Stealing this for the essay. With attribution, obviously." },
    ],
  },
  {
    by: "astrid_l",
    heat: 0.81,
    body: "Clients ask for open plan and mean “bright.” They ask for a big window and mean “I want to feel like I'm somewhere.” Half of architecture is translating a request into the thing behind it. #architecture",
    replies: [
      {
        by: "clara_wu",
        body: "Same in product. “Make it faster” almost never means latency.",
      },
    ],
  },
  {
    by: "rory_mac",
    heat: 0.77,
    body: "The spruce I'm working today was standing in 1890. It'll be a guitar next month and someone will still be playing it in 2120. I get maybe six weeks of custody in the middle of that. Keeps the ego manageable.",
    replies: [
      { by: "wren", body: "Custody. That's the word for it. I'm borrowing that." },
      {
        by: "theo_ruiz",
        body: "Played a 1934 piano last week that had clearly been loved by four different people. You can hear it.",
      },
    ],
  },
  {
    by: "leilani_k",
    heat: 0.85,
    body: "Outplanted 400 fragments this month. Roughly 260 will make it. That ratio used to depress me and now I think of it as 260 corals that did not exist in March. Restoration is arithmetic you have to choose how to read. #marinebiology",
    replies: [
      {
        by: "cass_bee",
        body: "Same maths with hives over winter. You learn to count what survived, not what didn't.",
      },
      { by: "saraswati", body: "260 is a real number. Hold onto it." },
    ],
  },
  {
    by: "samir_dey",
    heat: 0.86,
    body: "The housing debate keeps quoting a supply figure that includes units under construction, units approved but unbuilt, and units that exist only in a spreadsheet. Three very different things wearing one number. #economics",
    replies: [
      {
        by: "tomas_bley",
        body: "And the third category gets counted twice in the same press release, routinely.",
      },
      {
        by: "astrid_l",
        body: "From inside the industry: approval to occupancy is four years minimum here. The number is a forecast pretending to be a fact.",
      },
    ],
  },
  {
    by: "felixwrites",
    heat: 0.89,
    body: "Cut 12,000 words from the manuscript today. They were good words. They were also load-bearing for a subplot I'd stopped believing in around chapter nine. The book got shorter and the book got better and those turn out to be the same sentence. #writing",
    replies: [
      { by: "june_park", body: "The good words are always the hardest ones to cut. That's why they're the ones that need cutting." },
      {
        by: "margit",
        body: "Twelve thousand. I need to sit down.",
        replies: [
          {
            by: "felixwrites",
            body: "@margit the trick is not counting them until afterwards.",
          },
        ],
      },
      {
        by: "felixwrites",
        body: "@margit they're in a file called maybe.txt and I will never open it again and we both know it.",
      },
    ],
  },
  {
    by: "theo_ruiz",
    heat: 0.8,
    body: "Practised one four-bar phrase for two hours last night. Not because it was hard. Because it was almost right, and almost is a specific distance you can only close by walking it. #jazz",
    replies: [
      {
        by: "nadia_v",
        body: "Almost right is the most expensive place to be in any discipline.",
      },
      { by: "rory_mac", body: "The last half-millimetre takes longer than the first ten." },
    ],
  },
  {
    by: "cass_bee",
    heat: 0.74,
    body: "The agronomist told me my hedgerows were “unproductive land.” They're forty metres of forage that keeps forty hives alive through June. Productivity depends entirely on what you've decided to count. #beekeeping",
    replies: [
      {
        by: "samir_dey",
        body: "This is the measurement problem in one hedgerow. What isn't counted isn't valued, and then isn't funded.",
      },
      { by: "nkechi", body: "Everything good I cook depends on someone refusing this logic." },
    ],
  },
  {
    by: "jpx",
    heat: 0.78,
    body: "Shipped a patch that removes a mechanic I spent five months building. Players never engaged with it and I kept insisting they would. Five months is not a reason to keep something. It's just a reason it hurts. #gamedev",
    replies: [
      { by: "clara_wu", body: "Sunk cost has never once been a design argument and it always feels like one." },
      { by: "quietcode", body: "Respect. Genuinely." },
    ],
  },
  {
    by: "anab",
    heat: 0.75,
    body: "Spent the morning not photographing something. A family were arguing outside the market and the light was perfect and it wasn't mine to take. The pictures you don't make are part of the body of work too. #documentary",
    replies: [
      { by: "june_park", body: "There's a version of this in writing about people you know." },
      { by: "old_maps", body: "And in archives. Some things get catalogued and not displayed, deliberately." },
    ],
  },
  {
    by: "mira_okonkwo",
    heat: 0.72,
    body: "Unpopular: most “accessibility improvements” to type are just good typography that we should have been doing anyway. Larger x-height, real contrast, generous leading. None of that is a compromise. It's the job. #typography #design",
  },
  {
    by: "quietcode",
    heat: 0.7,
    body: "Reading a 1978 paper this morning and the authors just… explain the idea. No related-work throat-clearing, no defensive framing. Twelve pages, one idea, done. We've lost something. #research",
    replies: [
      { by: "nadia_v", body: "The old Annals papers are like this too. Ruthless and readable." },
    ],
  },
  {
    by: "clara_wu",
    heat: 0.73,
    body: "Shipped the empty state before the feature. On purpose. If you can't write an honest sentence explaining why there's nothing here yet, you don't understand the feature well enough to build it. #design",
    replies: [
      { by: "jpx", body: "This is a genuinely good heuristic and I'm annoyed I hadn't heard it." },
    ],
  },
  {
    by: "tomas_bley",
    heat: 0.71,
    body: "A street is not a road with shops. A road moves people through. A street asks them to stay. Nearly every failed high street I've studied was quietly converted from the second thing into the first. #urbanism #design",
  },
  {
    by: "hbernal",
    heat: 0.76,
    body: "The photons I measured last night left their source before the Andes finished rising. Nothing about that is useful to my paper and I think about it every single night. #astronomy",
    replies: [
      { by: "felixwrites", body: "Put it in the paper. Bury it in the acknowledgements where they can't stop you." },
    ],
  },
  {
    by: "june_park",
    heat: 0.69,
    body: "Editing someone else's poem is the most intimate reading there is. You have to understand what they meant well enough to know which parts aren't doing it yet — and then say so without breaking anything. #writing",
  },
  {
    by: "wren",
    heat: 0.68,
    body: "Glue, thread, paper, patience. Four materials, and only one of them is ever in short supply. #bookbinding",
    replies: [{ by: "rory_mac", body: "Ha. Same four, different order." }],
  },
  {
    by: "nkechi",
    heat: 0.79,
    body: "Cooked my grandmother's stew from the recipe she wrote down and it was wrong. Cooked it from memory and it was right. She wrote down what she did. She never wrote down what she watched for. #cooking",
    replies: [
      { by: "margit", body: "This is exactly what gets lost between two languages. The watching-for." },
      { by: "nkechi", body: "@margit I've started writing the watching-for in the margins. It's twice as long as the recipe." },
    ],
  },
  {
    by: "dev_halloran",
    heat: 0.72,
    body: "Every system I've maintained has one file that everyone is afraid of. Not because it's bad — because it's the only thing that understands the actual business rules, and nobody has written those down anywhere else. #engineering",
    replies: [
      { by: "quietcode", body: "The scary file is documentation that happens to execute." },
    ],
  },
  {
    by: "saraswati",
    heat: 0.74,
    body: "Reviewer asked me to soften a sentence because it “reads as alarming.” The finding is alarming. Softening the prose doesn't soften the ocean. #climate",
    replies: [
      { by: "leilani_k", body: "Had the same note last year. I kept the sentence." },
      { by: "hbernal", body: "Keep the sentence." },
    ],
  },
  {
    by: "astrid_l",
    heat: 0.7,
    body: "Stairs are the most honest part of a building. You cannot fake a good stair. Riser, tread, handrail, light — get any one wrong and the body knows before the eye does. #architecture",
  },
  {
    by: "old_maps",
    heat: 0.67,
    body: "Fun fact for a Tuesday: several 18th-century atlases include islands that were never there. Copied from earlier atlases, which copied earlier ones. Some stayed on official charts until the 1870s. Citation without verification is not new. #cartography",
    replies: [
      { by: "nadia_v", body: "There are theorems with this same history. Cited, never checked." },
      { by: "dev_halloran", body: "Stack Overflow answers, essentially." },
    ],
  },
  {
    by: "theo_ruiz",
    heat: 0.66,
    body: "Rest notes are notes. If you don't play them like notes the whole bar sounds like a mistake with confidence. #jazz",
  },
  {
    by: "nadia_v",
    heat: 0.71,
    body: "The hardest part of combinatorics is not counting the objects. It's proving you counted each one exactly once. Almost every wrong answer in this field is a double-count wearing a disguise. #mathematics",
  },
  {
    by: "jpx",
    heat: 0.69,
    body: "Three years solo on this game. Some weeks it's the best job on earth and some weeks it's a spreadsheet and a bug that only reproduces on Tuesdays. Both are the job. #gamedev",
    replies: [{ by: "wren", body: "Every craft has the Tuesday bug. Solidarity." }],
  },
  {
    by: "cass_bee",
    heat: 0.65,
    body: "The bees swarmed into the neighbour's chimney. He called me at six in the morning to say — and I am quoting exactly — “your animals are in my house.” Fair. #beekeeping",
    replies: [
      { by: "nkechi", body: "“Your animals are in my house” is a perfect sentence and I hope you framed it." },
    ],
  },
  {
    by: "anab",
    heat: 0.68,
    body: "Ten years of notebooks. The pictures I'm proudest of are all in the pages where I wrote the most beforehand. Turns out looking is a thing you can prepare for. #documentary",
  },
  {
    by: "margit",
    heat: 0.64,
    body: "Untranslatable is almost always a lie. What people mean is expensive to translate — it costs a clause, a footnote, or a small betrayal. #translation",
  },
  {
    by: "samir_dey",
    heat: 0.7,
    body: "If a statistic surprises you, find out what it excludes before you quote it. That single habit would improve about 60% of the economics discourse I see, and yes, I know how that number sounds. #economics",
  },
  {
    by: "leilani_k",
    heat: 0.67,
    body: "The reef at 6am is the loudest place I know. Snapping shrimp, parrotfish grinding coral, something enormous moving in the blue. People think underwater is quiet because we're bad at listening. #marinebiology",
  },
  {
    by: "rory_mac",
    heat: 0.63,
    body: "Customer asked why the guitar costs what it costs. Showed him the timber invoice, the twelve weeks, the two I've thrown away this year. He paid. Most people are reasonable when you show your work. #lutherie",
  },
  {
    by: "mira_okonkwo",
    heat: 0.66,
    body: "Set a book of my grandfather's letters this month. His handwriting slants forward until 1969 and then stops slanting. I set the whole book in one weight and it felt like flattening him. Went back and did it properly. #typography",
    replies: [
      { by: "wren", body: "This is why I don't rebind everything to match. The mismatch is the record." },
      { by: "june_park", body: "Oh, this is beautiful." },
    ],
  },
  {
    by: "hbernal",
    heat: 0.62,
    body: "Clouds. Six hours of clouds. The most advanced instrument on this mountain and it has been comprehensively defeated by water vapour, as it is roughly forty nights a year. #astronomy",
  },
  {
    by: "clara_wu",
    heat: 0.65,
    body: "The best onboarding I've ever designed was three screens shorter than the one it replaced and had a 40% better completion rate. I got asked what we added. Nothing. That was the feature. #design",
  },
  {
    by: "quietcode",
    heat: 0.64,
    body: "Error messages are a user interface and they are almost always designed by whoever was closest to the exception. #compilers",
    replies: [
      { by: "clara_wu", body: "I would like this engraved somewhere prominent." },
      { by: "dev_halloran", body: "Guilty. Repeatedly, historically guilty." },
    ],
  },
  {
    by: "felixwrites",
    heat: 0.66,
    body: "Someone asked what I do when I'm blocked. I go and read something far better than anything I could write. It's either medicine or poison and you find out within a page. #writing",
  },
  {
    by: "tomas_bley",
    heat: 0.63,
    body: "Widened the road to fix the congestion. Congestion returned in fourteen months, with more of it. This has now happened enough times that it has a name, a literature, and no apparent effect on policy. #urbanism",
  },
  {
    by: "june_park",
    heat: 0.61,
    body: "Reading a poem out loud is not a performance of it. It's a test. The sentence that trips your tongue is the sentence that was hiding something. #writing",
  },
  {
    by: "astrid_l",
    heat: 0.6,
    body: "Daylight is free and we keep designing buildings that refuse it. Not for cost — for floor plate efficiency, which is a phrase that has probably done more damage to human wellbeing than any other in my profession. #architecture",
  },
  {
    by: "nkechi",
    heat: 0.62,
    body: "Restaurant kitchens taught me speed. Home cooking taught me that speed was never the point. Both were expensive lessons and I'd pay for them again. #cooking",
  },
  {
    by: "saraswati",
    heat: 0.63,
    body: "Someone asked what keeps me going with all this data. Honestly: the data. Every dataset is thousands of people who went out and measured something carefully. That's not despair. That's the opposite. #climate",
    replies: [
      { by: "hbernal", body: "Yes. Someone calibrated that instrument at 4am and never got thanked." },
      { by: "leilani_k", body: "Needed this today, genuinely." },
    ],
  },
  {
    by: "wren",
    heat: 0.59,
    body: "The 1911 notebook has a pressed leaf at page 40. Nobody recorded it in the catalogue. It's in there now. #bookbinding",
  },
  {
    by: "dev_halloran",
    heat: 0.61,
    body: "Ran the migration in a transaction on a copy first. Took an extra ninety minutes. Found two bugs. Ninety minutes is the cheapest insurance in this industry and I still have to argue for it. #engineering",
  },
  {
    by: "nadia_v",
    heat: 0.58,
    body: "Told a student their proof was wrong. They asked where. Took me forty minutes to find it, which means it was a good proof — just not a true one. Those are different qualities. #mathematics",
  },
  {
    by: "theo_ruiz",
    heat: 0.6,
    body: "Played to eleven people last night. Two of them were listening properly. That's a better night than a hundred people not listening, and it took me fifteen years to mean that. #jazz",
  },
  {
    by: "anab",
    heat: 0.57,
    body: "The best interview question I know: “what did you notice?” Not what happened. What they noticed. Every answer is different and every one of them is true. #documentary",
  },
  {
    by: "old_maps",
    heat: 0.59,
    body: "A reader asked for the “original” map of the estuary. There are eleven, from four surveys, and they disagree about where the water was. Originals are a plural noun here. #cartography",
  },
  {
    by: "cass_bee",
    heat: 0.56,
    body: "First real warmth of the season and every hive is flying. You can hear the whole field from the gate. Ten months of the year this is a business and about eight days of it it's the best thing anyone has ever done. #beekeeping",
  },
  {
    by: "jpx",
    heat: 0.58,
    body: "Player emailed to say the game helped during a bad stretch. Read it four times. Whatever the numbers do this month, that email happened. #gamedev",
  },
  {
    by: "margit",
    heat: 0.55,
    body: "Finished the Sørensen novel. Nine months, 340 pages, one sentence in chapter twelve that I've rewritten forty times and still don't have. Sending it anyway. #translation",
    replies: [
      { by: "felixwrites", body: "Sending it anyway is the whole profession." },
      { by: "june_park", body: "Which sentence? I want to see the sentence." },
    ],
  },
  {
    by: "samir_dey",
    heat: 0.57,
    body: "Reminder that “the average” is doing enormous unpaid labour in most headlines you read this week. #economics",
  },
  {
    by: "rory_mac",
    heat: 0.54,
    body: "Twenty-two years in and I still tap the top plate and listen before I close the box. Not for any measurable reason. It's just the last thing you can do while it's still only wood. #lutherie",
  },
];
