// Demo dossiers & community mysteries for "Whatever Happened To?"
// Includes the 3 live-tested queries plus iconic nostalgia cards.

window.WHT_DEMO_DOSSIERS = [
  {
    id: "los-panchos-okaloosa",
    queryAliases: ["los panchos", "los panchos okaloosa", "los panchos on okaloosa island", "los panchos fort walton"],
    title: "Los Panchos",
    subtitle: "110 Amberjack Dr · Okaloosa Island, Fort Walton Beach, FL",
    category: "place",
    categoryLabel: "Local Restaurant",
    status: "closed",
    statusText: "Permanently Closed",
    nowBadge: "Now: Asiago's Skillet",
    era: "1964 – 2000s",
    city: "Fort Walton Beach, FL",
    decade: "1970s",
    confidence: "High",
    sensitive: false,
    accentGradient: "linear-gradient(135deg, #D95D39 0%, #9E2A2B 100%)",
    emoji: "🌮",
    thenSnapshot: "Opened in 1964 by Consuelo Duncan (from Waco, TX). A beloved Okaloosa Island Mexican restaurant famous for family recipes & holiday tamales.",
    nowSnapshot: "Permanently closed after decades on the island. The original 110 Amberjack Dr building is now home to Asiago's Skillet.",
    story: "For generations of locals growing up around Fort Walton Beach and Okaloosa Island in the 70s, 80s, and 90s, Los Panchos was more than a Mexican restaurant—it was a community institution. Founded by Consuelo Duncan in 1964, it became known for its warm family atmosphere, generational holiday tamale-making traditions, and as a rite-of-passage first summer job for local teens.",
    timeline: [
      { year: "1964", event: "Consuelo Duncan opens Los Panchos on Okaloosa Island after moving from Waco, Texas." },
      { year: "1970s–90s", event: "Becomes an iconic Emerald Coast family staple and summer job hub for local students." },
      { year: "1999", event: "Long-time ownership looks to retire and pass on the restaurant and its classic menu." },
      { year: "2000s", event: "Operates under later listings before permanently closing; corporate filings go inactive." },
      { year: "Nov 2012", event: "Founder Consuelo Duncan passes away at age 89, remembered warmly across the community." },
      { year: "Today", event: "The 110 Amberjack Dr location is now home to Asiago's Skillet." }
    ],
    highlights: [
      "Famous for generational holiday tamale-making traditions",
      "Original address: 110 Amberjack Dr, Okaloosa Island",
      "Replaced by Asiago's Skillet"
    ],
    sources: ["Local Newspaper Archives", "Florida Sunbiz Filings", "Legacy.com", "Current Address Listings"],
    featured: true
  },
  {
    id: "choctawhatchee-high-school",
    queryAliases: ["choctawhatchee", "choctawhatchee high school", "choctaw high", "choctaw", "big green"],
    title: "Choctawhatchee High School",
    subtitle: "Fort Walton Beach, FL · Okaloosa County",
    category: "school",
    categoryLabel: "High School",
    status: "active",
    statusText: "Active & Thriving",
    nowBadge: "Est. Sept 22, 1952",
    era: "1952 – Present",
    city: "Fort Walton Beach, FL",
    decade: "1950s",
    confidence: "High",
    sensitive: false,
    accentGradient: "linear-gradient(135deg, #0F766E 0%, #064E3B 100%)",
    emoji: "🎓",
    thenSnapshot: "Opened Sept 22, 1952 in Shalimar to unite students from 6 surrounding towns. Original campus later became Meigs Middle School.",
    nowSnapshot: "Thriving in Fort Walton Beach with an FPL aerospace flight-sim lab, new 2026 Gaming & Simulation track, AP Honor Roll status, and a new 11-ft Homecoming totem pole.",
    story: "Named 'Choctawhatchee'—a Creek word meaning 'Coming Together'—via a 1952 local newspaper contest, Choctaw unified students from Fort Walton Beach, Destin, Niceville, Shalimar, Wright, and Ocean City. Today it houses Okaloosa County's first IB Diploma Programme and continues modernizing with major STEM and aerospace upgrades.",
    timeline: [
      { year: "1952", event: "Opens in Shalimar on September 22 as a consolidated county high school ('Go Big Green!')." },
      { year: "Campus Move", event: "Relocates to its current Fort Walton Beach campus; original building becomes Meigs Middle School." },
      { year: "Recent", event: "Launches FPL-funded aerospace lab & flight simulation center; earns College Board AP School Honor Roll." },
      { year: "2025–2026", event: "Unveils a new 11-foot, 250-lb hand-carved Homecoming totem pole." },
      { year: "2026–2027", event: "Introduces a new Gaming & Simulation CTE pathway (Python, JavaScript, Unity)." }
    ],
    highlights: [
      "Notable Alumni: NASA Astronaut Richard O. Covey",
      "Notable Alumni: Brian Marshall (Creed / Alter Bridge) & Shane Gibson (Korn)",
      "Notable Alumni: Supermodel Carolyn Murphy & NFL players Richie Grant, Jackie Burkett"
    ],
    sources: ["Okaloosa County School District", "Mid Bay News", "Wikipedia", "Destin Chamber"],
    featured: true
  },
  {
    id: "dain-babb-shalimar",
    queryAliases: ["dain babb", "dain babb shalimar", "dain babb from shalimar", "dain andrew babb"],
    title: "Dain Andrew Babb",
    subtitle: "Shalimar, Florida · Okaloosa County",
    category: "person",
    categoryLabel: "Person (Public Records)",
    status: "public_record",
    statusText: "Public Records & News Only",
    nowBadge: "Privacy Guardrails Active",
    era: "2007 – 2026",
    city: "Shalimar, FL",
    decade: "2020s",
    confidence: "High — Name + Town Match",
    sensitive: true,
    accentGradient: "linear-gradient(135deg, #334155 0%, #0F172A 100%)",
    emoji: "📰",
    thenSnapshot: "Listed in public Florida business records (Sunbiz) as a former registered agent and principal for LLC filings in Shalimar, FL.",
    nowSnapshot: "Appeared in Okaloosa County Sheriff's Office local news reports and public booking records in August and November 2026.",
    story: "Public Florida Division of Corporations records and local Okaloosa County news reports indicate Dain A. Babb (age 59) remained in the Shalimar, Florida area. In keeping with strict privacy guidelines, this summary includes only public news reports and public state business filings—never private addresses or contact information.",
    timeline: [
      { year: "2007", event: "Appeared in Florida First District Court of Appeal public dockets." },
      { year: "Past Filings", event: "Listed on Florida Sunbiz records as a former registered agent/principal for LLCs in Shalimar, FL." },
      { year: "Aug 2026", event: "Arrested in Okaloosa County on a controlled substance possession charge (per local booking records)." },
      { year: "Nov 2026", event: "Arrested and booked by the Okaloosa County Sheriff's Office facing drug-related charges including trafficking in fentanyl (charges are allegations unless convicted)." }
    ],
    highlights: [
      "Private home addresses and phone numbers are strictly excluded",
      "Criminal charges are reported neutrally as allegations per public sheriff reports",
      "Viral social card export is disabled on sensitive personal dossiers"
    ],
    sources: ["Patch (Okaloosa County Sheriff's Office Report)", "Florida Sunbiz Business Records", "Public Court & County Booking Records"],
    featured: false
  },
  {
    id: "blockbuster-video",
    queryAliases: ["blockbuster", "blockbuster video", "last blockbuster"],
    title: "Blockbuster Video",
    subtitle: "Global Video Rental Chain · Peak: 9,094 Stores",
    category: "popculture",
    categoryLabel: "Iconic Brand",
    status: "evolved",
    statusText: "1 Store Left Alive",
    nowBadge: "Bend, Oregon",
    era: "1985 – Present",
    city: "Bend, OR (Last Store)",
    decade: "1990s",
    confidence: "High",
    sensitive: false,
    accentGradient: "linear-gradient(135deg, #1D4ED8 0%, #1E3A8A 100%)",
    emoji: "📼",
    thenSnapshot: "Friday-night ritual for millions. Peaked at 9,094 stores worldwide in 2004 with 84,000 employees—and famously passed on buying Netflix for $50M in 2000.",
    nowSnapshot: "Corporate stores closed by 2014, but ONE independently franchised Blockbuster still operates in Bend, Oregon—complete with blue carpet, merch, and movie rentals.",
    story: "Founded in Dallas in 1985, Blockbuster defined the home-entertainment era. After passing on Netflix in 2000 and struggling with debt as streaming and Redbox surged, Blockbuster filed for bankruptcy in 2010. Yet one franchise in Bend, Oregon refused to quit, becoming the world's last standing Blockbuster and a global nostalgia pilgrimage site.",
    timeline: [
      { year: "1985", event: "First Blockbuster Video opens in Dallas, Texas." },
      { year: "2000", event: "Famously declines an offer to acquire Netflix for $50 million." },
      { year: "2004", event: "Reaches all-time peak of 9,094 stores globally." },
      { year: "2010–2014", event: "Files for Chapter 11 bankruptcy; Dish Network buys brand and closes remaining corporate stores." },
      { year: "2019–Today", event: "The Bend, Oregon franchise becomes the last Blockbuster on Earth and remains open today." }
    ],
    highlights: [
      "The Bend, OR store still issues laminated membership cards",
      "Dish Network still owns the Blockbuster trademark",
      "Featured in the documentary 'The Last Blockbuster'"
    ],
    sources: ["Wikipedia", "The Last Blockbuster (Bend, OR)", "SEC & Bankruptcy Filings"],
    featured: true
  },
  {
    id: "toys-r-us",
    queryAliases: ["toys r us", "toys \"r\" us", "geoffrey the giraffe"],
    title: "Toys \"R\" Us",
    subtitle: "Iconic Toy Superstore · Geoffrey the Giraffe",
    category: "popculture",
    categoryLabel: "Iconic Brand",
    status: "evolved",
    statusText: "Rebranded & Returned",
    nowBadge: "Inside Macy's + Flagships",
    era: "1948 – Present",
    city: "Nationwide (USA)",
    decade: "1990s",
    confidence: "High",
    sensitive: false,
    accentGradient: "linear-gradient(135deg, #7C3AED 0%, #4C1D95 100%)",
    emoji: "🦒",
    thenSnapshot: "Every kid's dream warehouse of toys, bikes, and video game slips—peaking at over 800 U.S. stores before a $5B leveraged buyout saddled it with debt.",
    nowSnapshot: "Liquidated all U.S. standalone stores in 2018, then came back to life via WHP Global: now operating shop-in-shops inside every Macy's plus new flagship & airport stores.",
    story: "Started by Charles Lazarus in 1948, Toys 'R' Us dominated childhoods for decades. Crushed by debt from its 2005 private-equity buyout and competition from Amazon and Walmart, it shut all U.S. stores in 2018. Since 2021, brand owner WHP Global has revived Geoffrey the Giraffe inside Macy's stores, American Dream mall, and new airport & cruise locations.",
    timeline: [
      { year: "1948", event: "Charles Lazarus opens Children's Bargain Town in Washington, D.C." },
      { year: "1957", event: "First Toys 'R' Us supermarket-style toy store opens." },
      { year: "2005", event: "Taken private in a $6.6B leveraged buyout, adding massive debt." },
      { year: "2018", event: "Closes all remaining U.S. standalone stores; international stores largely survive." },
      { year: "2022–Today", event: "Returns nationwide inside 400+ Macy's locations plus flagship stores." }
    ],
    highlights: [
      "International stores in Canada, Japan, and Europe never fully closed",
      "Flagship 2-story store operates at American Dream Mall in NJ",
      "Shop-in-shops live inside Macy's nationwide"
    ],
    sources: ["WHP Global", "Macy's Retail Announcements", "Retail Dive Archives"],
    featured: true
  }
];

window.WHT_INITIAL_MYSTERIES = [
  {
    id: "m1",
    question: "Whatever happened to the old arcade on the Okaloosa Island Boardwalk?",
    city: "Fort Walton Beach, FL",
    decade: "1990s",
    author: "EmeraldCoast94",
    timeAgo: "2h ago",
    status: "Answered",
    replies: [
      {
        author: "BeachBum_88",
        timeAgo: "1h ago",
        text: "Spent half my childhood allowance on Street Fighter II there! Most of the boardwalk got completely renovated in the 2010s—now it's modernized restaurants and shops like Rockin Tacos & The Crab Trap."
      }
    ]
  },
  {
    id: "m2",
    question: "Does anyone remember the exact recipe for Los Panchos' salsa and holiday tamales?",
    city: "Fort Walton Beach, FL",
    decade: "1980s",
    author: "ChoctawClassOf89",
    timeAgo: "5h ago",
    status: "Open",
    replies: [
      {
        author: "IslandLocal",
        timeAgo: "3h ago",
        text: "My mom used to pre-order two dozen tamales every December! The family guarded that recipe closely, though a couple former cooks still make them for family gatherings."
      }
    ]
  },
  {
    id: "m3",
    question: "Whatever happened to Santa Rosa Mall's indoor carousel and movie theater?",
    city: "Mary Esther, FL",
    decade: "1990s",
    author: "PanhandleKid",
    timeAgo: "1d ago",
    status: "Answered",
    replies: [
      {
        author: "FWB_History",
        timeAgo: "18h ago",
        text: "The mall transitioned heavily over the last decade—anchor stores changed, parts were redeveloped into open-air retail/apartments, and the old movie theater closed years ago."
      }
    ]
  }
];
