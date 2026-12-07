// Search & Story Engine for "Whatever Happened To?"
// Supports:
//   1. Instant cached / demo dossiers
//   2. Live Gemini API with Google Search Grounding (when user adds a Gemini API key in Settings)

window.WHTEngine = (function () {
  const STORAGE_KEY_API = "wht_gemini_api_key";
  const STORAGE_KEY_SERPER = "wht_serper_api_key";
  const STORAGE_KEY_TAVILY = "wht_tavily_api_key";
  const STORAGE_KEY_CACHE = "wht_dossier_cache_v2";

  function getApiKey() {
    return (localStorage.getItem(STORAGE_KEY_API) || "").trim();
  }

  function setApiKey(key) {
    const clean = (key || "").trim();
    if (clean) {
      localStorage.setItem(STORAGE_KEY_API, clean);
    } else {
      localStorage.removeItem(STORAGE_KEY_API);
    }
  }

  function getSerperKey() {
    return (localStorage.getItem(STORAGE_KEY_SERPER) || "").trim();
  }

  function setSerperKey(key) {
    const clean = (key || "").trim();
    if (clean) {
      localStorage.setItem(STORAGE_KEY_SERPER, clean);
    } else {
      localStorage.removeItem(STORAGE_KEY_SERPER);
    }
  }

  function getTavilyKey() {
    return (localStorage.getItem(STORAGE_KEY_TAVILY) || "").trim();
  }

  function setTavilyKey(key) {
    const clean = (key || "").trim();
    if (clean) {
      localStorage.setItem(STORAGE_KEY_TAVILY, clean);
    } else {
      localStorage.removeItem(STORAGE_KEY_TAVILY);
    }
  }

  function getCachedDossiers() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY_CACHE) || "[]");
    } catch {
      return [];
    }
  }

  function saveToCache(dossier) {
    const list = getCachedDossiers().filter((d) => d.id !== dossier.id);
    list.unshift(dossier);
    localStorage.setItem(STORAGE_KEY_CACHE, JSON.stringify(list.slice(0, 30)));
  }

  function normalize(str) {
    return (str || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function findLocalMatch(query, city) {
    const q = normalize(query);
    const full = normalize(query + " " + (city || ""));
    const all = [...getCachedDossiers(), ...window.WHT_DEMO_DOSSIERS];

    for (const d of all) {
      const titleNorm = normalize(d.title);
      if (titleNorm === q || titleNorm.includes(q) || q.includes(titleNorm)) {
        return d;
      }
      if (d.queryAliases) {
        for (const alias of d.queryAliases) {
          const a = normalize(alias);
          if (a === q || full.includes(a) || q.includes(a)) {
            return d;
          }
        }
      }
    }
    return null;
  }

  function buildResearchPrompt(query, city, decade) {
    return `Conduct thorough web research on: "${query}"${city ? ` (location context: "${city}")` : ""}${decade && decade !== "Any Era" ? ` (era: ${decade})` : ""}.

Search broadly across historical archives, military service records, obituaries, local newspapers, Wikipedia, business registries, school archives, and public directories.

Write a detailed, factual research report covering everything verified by Google Search:
- Identity, nicknames, and what they are/were known for
- Career, military service (exact units, campaigns, stations, dates), or business history
- Cities and states lived in or associated with (city & state only — omit private street addresses and phone numbers)
- Family ties, obituaries, or community legacy if publicly documented
- Current status (what happened, what replaced it, or where they are today)
- Exact years, dates, and concrete details from the search results

CRITICAL ACCURACY RULES:
- ONLY state facts directly supported by your Google Search results.
- NEVER invent, guess, or assume legal/criminal records or generic boilerplate.
- If very little is found online, say so plainly.`;
  }

  function buildFormatPrompt(query, city, decade, researchNotes) {
    return `You are formatting verified research notes into a JSON dossier card for the mobile app "Whatever Happened To?".

Subject searched: "${query}"${city ? ` (${city})` : ""}${decade && decade !== "Any Era" ? ` [${decade}]` : ""}

VERIFIED RESEARCH NOTES:
${researchNotes}

RULES:
- Preserve ALL specific, concrete details from the research notes (exact dates, military branch/campaigns/stations, civil service vs. active duty, cities, businesses, milestones). Do NOT water them down into vague generic sentences!
- ONLY include facts explicitly present in the research notes above. Ignore any search results that are about a DIFFERENT person/name (e.g. similar spellings like Whiteman/Witzman) or generic "last name meaning" pages.
- NEVER write "is survived by" about the subject unless a source explicitly states THAT SUBJECT has passed away. If an obituary is for their spouse/relative, write "His/Her [relation] [Name] passed away in [year]."
- Never assume a spouse or family member shares a surname unless explicitly written that way in the source.
- Double-check spelling of all personal names and international place names against the source text.
- Exclude private street addresses and personal phone numbers.
- Set "sensitive": true ONLY if the research notes actually describe criminal arrests/charges. Otherwise set "sensitive": false.
- Include "usedSourceIndices": an array of the 1-based source numbers (e.g. [1, 3]) that you ACTUALLY used and that genuinely match the subject. Omit unrelated/spam sources!

Return ONLY valid JSON (no markdown fences) with this exact schema:
{
  "title": "Full display name (include nickname if known)",
  "subtitle": "Key association & primary cities/states",
  "category": "place" | "school" | "person" | "popculture",
  "categoryLabel": "e.g. Person · Historical & Public Records, Local Restaurant, High School, Iconic Brand",
  "status": "closed" | "active" | "evolved" | "public_record" | "unknown",
  "statusText": "Short 2-4 word status badge",
  "nowBadge": "Short 2-4 word highlight (e.g. 'U.S. Navy · Deep Freeze' or 'Now: Asiago's Skillet')",
  "era": "e.g. 1960s – Present",
  "city": "Primary City, State",
  "decade": "Primary decade e.g. 1960s",
  "confidence": "High | Medium | Low",
  "sensitive": false,
  "emoji": "Single fitting emoji",
  "thenSnapshot": "2 concrete sentences with real specifics about their earlier history / service / origins.",
  "nowSnapshot": "2 concrete sentences about later life, legacy, residences, or current status.",
  "story": "A rich 3-5 sentence narrative packed with the real verified details from the research notes.",
  "timeline": [
    { "year": "Exact Year or Era", "event": "Specific verified milestone" }
  ],
  "highlights": ["Specific key detail 1", "Specific key detail 2", "Specific key detail 3", "Specific key detail 4"],
  "usedSourceIndices": [1, 2],
  "sources": ["Source Name 1", "Source Name 2"]
}`;
  }

  function pickGradient(category, sensitive) {
    if (sensitive || category === "person") {
      return "linear-gradient(135deg, #334155 0%, #0F172A 100%)";
    }
    if (category === "school") {
      return "linear-gradient(135deg, #0F766E 0%, #064E3B 100%)";
    }
    if (category === "popculture") {
      return "linear-gradient(135deg, #4F46E5 0%, #312E81 100%)";
    }
    return "linear-gradient(135deg, #D95D39 0%, #9E2A2B 100%)";
  }

  async function callGeminiModel(model, apiKey, prompt, useGoogleSearch) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const body = {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2 }
    };
    if (useGoogleSearch) {
      body.tools = [{ google_search: {} }];
    }

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      let msg = `HTTP ${response.status}`;
      try {
        const errJson = await response.json();
        msg = errJson?.error?.message || msg;
      } catch {
        const txt = await response.text();
        if (txt) msg = txt.slice(0, 180);
      }
      const err = new Error(msg);
      err.status = response.status;
      throw err;
    }

    return response.json();
  }

  async function runLiveGeminiSearch(query, city, decade, apiKey) {
    // STEP 1: Deep Grounded Research (REQUIRES Google Search — never silently hallucinate without search)
    const researchPrompt = buildResearchPrompt(query, city, decade);
    const searchModels = ["gemini-3.8-flash", "gemini-3.5-flash-lite"];

    let researchData = null;
    let activeModel = null;
    const errors = [];

    for (const model of searchModels) {
      try {
        researchData = await callGeminiModel(model, apiKey, researchPrompt, true);
        activeModel = model;
        break;
      } catch (err) {
        errors.push(`${model}: ${err.message}`);
        if (err.status === 401 || /API key not valid|API_KEY_INVALID/i.test(err.message)) {
          throw new Error("Your Gemini API key appears invalid. Double-check that you copied the full key starting with 'AIza'.");
        }
      }
    }

    if (!researchData) {
      throw new Error(
        `Live Google Search failed (${errors.join(" | ")}). We refused to guess without live web results.`
      );
    }

    const researchNotes =
      researchData?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || "")
        .join("\n")
        .trim() || "";

    const groundingChunks =
      researchData?.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const webSources = groundingChunks
      .map((c) => c?.web)
      .filter((w) => w && (w.title || w.uri))
      .slice(0, 6)
      .map((w) => ({ title: w.title || "Web Source", uri: w.uri || "" }));

    // STEP 2: Format verified research notes into rich structured JSON dossier
    const formatPrompt = buildFormatPrompt(query, city, decade, researchNotes);
    let formatData;
    try {
      formatData = await callGeminiModel("gemini-3.5-flash-lite", apiKey, formatPrompt, false);
    } catch {
      formatData = await callGeminiModel(activeModel, apiKey, formatPrompt, false);
    }

    const rawText =
      formatData?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || "")
        .join("")
        .trim() || "";

    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("Research succeeded, but formatting the card failed. Please try again.");
    }

    const parsed = JSON.parse(jsonMatch[0]);

    const dossier = {
      id: "live-" + normalize(parsed.title || query).replace(/\s+/g, "-") + "-" + Date.now(),
      queryAliases: [query],
      title: parsed.title || query,
      subtitle: parsed.subtitle || city || "Live Search Result",
      category: parsed.category || "place",
      categoryLabel: parsed.categoryLabel || "Live Dossier",
      status: parsed.status || "unknown",
      statusText: parsed.statusText || "Researched Live",
      nowBadge: parsed.nowBadge || "Google Search Verified",
      era: parsed.era || decade || "Archive",
      city: parsed.city || city || "Unknown",
      decade: parsed.decade || decade || "1990s",
      confidence: parsed.confidence || "Medium",
      sensitive: Boolean(parsed.sensitive),
      accentGradient: pickGradient(parsed.category, parsed.sensitive),
      emoji: parsed.emoji || "🔎",
      thenSnapshot: parsed.thenSnapshot || "Historical details gathered from public web archives.",
      nowSnapshot: parsed.nowSnapshot || "Latest public status retrieved live.",
      story: parsed.story || researchNotes.slice(0, 500),
      timeline: Array.isArray(parsed.timeline) ? parsed.timeline : [],
      highlights: Array.isArray(parsed.highlights) ? parsed.highlights : [],
      sources: webSources.length > 0 ? webSources : (parsed.sources || ["Google Search"]),
      isLive: true,
      usedWebSearch: webSources.length > 0,
      sourceCount: webSources.length
    };

    saveToCache(dossier);
    return dossier;
  }

  async function callTavily(query, tavilyKey, maxResults = 8) {
    const response = await fetch("/api/tavily", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        apiKey: tavilyKey,
        query,
        search_depth: "advanced",
        max_results: maxResults
      })
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || `Tavily search failed (HTTP ${response.status})`);
    }
    return data;
  }

  function isRelevantResult(result, query) {
    const hay = normalize((result.title || "") + " " + (result.content || "") + " " + (result.url || ""));
    // Drop generic surname meaning / name origin SEO spam
    if (/last name.*meaning|surname.*origin|name meaning and origin|houseofnames|forebears\.io\/surnames/.test(hay)) {
      return false;
    }
    const tokens = normalize(query)
      .split(" ")
      .filter((t) => t.length >= 3 && !["the", "and", "from", "near", "high", "school", "del", "las", "los"].includes(t));
    if (tokens.length === 0) return true;
    if (tokens.length === 1) return hay.includes(tokens[0]);
    // Match if at least 2 query tokens appear (handles Spanish double surnames like "Carmen Witsman García" matching "Carmen Witsman")
    const matchCount = tokens.filter((t) => hay.includes(t)).length;
    return matchCount >= 2;
  }

  async function fetchFullPages(urls) {
    try {
      const response = await fetch("/api/fetch-pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ urls: urls.slice(0, 5) })
      });
      if (!response.ok) return {};
      const data = await response.json();
      return data.pages || {};
    } catch {
      return {};
    }
  }

  async function runTavilyPlusGemini(query, city, decade, apiKey, tavilyKey) {
    const quoted = query.includes(" ") ? `"${query.trim()}"` : query.trim();
    const extraParts = [city, decade !== "Any Era" ? decade : ""].filter(Boolean).join(" ");
    const cleanQuery = [quoted, extraParts].filter(Boolean).join(" ");
    const broadQuery = [query.trim(), extraParts, "Navy OR military OR career OR history"].filter(Boolean).join(" ");

    // Run 2 complementary searches in parallel (exact quoted match + broader career/history match)
    const [exactRes, broadRes] = await Promise.allSettled([
      callTavily(cleanQuery, tavilyKey, 7),
      callTavily(broadQuery, tavilyKey, 7)
    ]);

    const seenUrls = new Set();
    const results = [];
    const answers = [];

    for (const settled of [exactRes, broadRes]) {
      if (settled.status !== "fulfilled") continue;
      const d = settled.value;
      if (d.answer) answers.push(d.answer);
      for (const r of d.results || []) {
        const key = r.url || r.title;
        if (key && !seenUrls.has(key) && isRelevantResult(r, query)) {
          seenUrls.add(key);
          results.push(r);
        }
      }
    }

    if (results.length === 0 && answers.length === 0) {
      const firstErr = exactRes.status === "rejected" ? exactRes.reason : broadRes.reason;
      if (firstErr) throw firstErr;
      throw new Error(`No verified public web results matched "${query}". Try adding a city/state or post it to Ask Locals!`);
    }

    const indexedResults = results.slice(0, 10);

    const researchNotes = [
      answers.length ? `SYNTHESIZED SUMMARIES:\n${answers.join("\n\n")}` : "",
      "WEB SOURCES:",
      ...indexedResults.map((r, i) => `[${i + 1}] ${r.title || "Untitled"} (${r.url || ""})\n${r.content || ""}`)
    ]
      .filter(Boolean)
      .join("\n\n");

    const formatPrompt = buildFormatPrompt(query, city, decade, researchNotes);
    const formatData = await callGeminiModel("gemini-3.5-flash-lite", apiKey, formatPrompt, false);

    const rawText =
      formatData?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || "")
        .join("")
        .trim() || "";

    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("Web search succeeded, but formatting the card failed. Please try again.");
    }

    const parsed = JSON.parse(jsonMatch[0]);

    // Only display sources the AI actually cited (never junk/unrelated pages)
    const citedIndices = Array.isArray(parsed.usedSourceIndices)
      ? parsed.usedSourceIndices
          .map((n) => parseInt(n, 10) - 1)
          .filter((idx) => idx >= 0 && idx < indexedResults.length)
      : [];

    const chosenResults = citedIndices.length > 0
      ? [...new Set(citedIndices)].map((idx) => indexedResults[idx])
      : indexedResults.slice(0, 4);

    const webSources = chosenResults.map((r) => ({
      title: r.title || r.url || "Web Source",
      uri: r.url || ""
    }));

    const dossier = {
      id: "live-" + normalize(parsed.title || query).replace(/\s+/g, "-") + "-" + Date.now(),
      queryAliases: [query],
      title: parsed.title || query,
      subtitle: parsed.subtitle || city || "Live Web Search",
      category: parsed.category || "place",
      categoryLabel: parsed.categoryLabel || "Live Dossier",
      status: parsed.status || "unknown",
      statusText: parsed.statusText || "Researched Live",
      nowBadge: parsed.nowBadge || "Web Verified",
      era: parsed.era || decade || "Archive",
      city: parsed.city || city || "Unknown",
      decade: parsed.decade || decade || "1990s",
      confidence: parsed.confidence || "High",
      sensitive: Boolean(parsed.sensitive),
      accentGradient: pickGradient(parsed.category, parsed.sensitive),
      emoji: parsed.emoji || "🔎",
      thenSnapshot: parsed.thenSnapshot || "Historical details gathered from public web archives.",
      nowSnapshot: parsed.nowSnapshot || "Latest public status retrieved live.",
      story: parsed.story || (answers[0] || "").slice(0, 500),
      timeline: Array.isArray(parsed.timeline) ? parsed.timeline : [],
      highlights: Array.isArray(parsed.highlights) ? parsed.highlights : [],
      sources: webSources.length > 0 ? webSources : (parsed.sources || ["Tavily Web Search"]),
      isLive: true,
      usedWebSearch: true,
      sourceCount: webSources.length
    };

    saveToCache(dossier);
    return dossier;
  }

  async function callSerperImages(q, serperKey, num = 5) {
    const response = await fetch("/api/serper-images", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ apiKey: serperKey, q, num })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || `Serper image search failed (HTTP ${response.status})`);
    }
    return data.images || [];
  }

  function filterImageCandidates(images, excludeUrl = "") {
    const out = [];
    const seen = new Set(excludeUrl ? [excludeUrl] : []);
    for (const img of images || []) {
      const url = img.imageUrl || "";
      if (!url || seen.has(url)) continue;
      if (!/^https?:\/\//i.test(url)) continue;
      if (/shutterstock|gettyimages|istockphoto|alamy|123rf|dreamstime|svg$/i.test(url)) continue;
      seen.add(url);
      out.push({
        imageUrl: url,
        thumbnailUrl: img.thumbnailUrl || url,
        title: img.title || "",
        source: img.domain || img.source || "Web",
        link: img.link || url,
        verified: false
      });
    }
    return out;
  }

  async function fetchThenNowPhotos(dossier, serperKey) {
    if (!serperKey) return null;
    const title = (dossier.title || "").trim();
    const quoted = title.includes(" ") ? `"${title}"` : title;
    const city = dossier.city && dossier.city !== "Unknown" ? dossier.city : "";

    let thenQ = `${quoted} ${city} vintage OR old photo`.trim();
    let nowQ = `${quoted} ${city} today OR 2025 OR 2026`.trim();

    if (dossier.category === "person") {
      thenQ = `${quoted} ${city} yearbook OR young OR vintage OR military`.trim();
      nowQ = `${quoted} ${city} photo OR news`.trim();
    } else if (dossier.status === "closed" && /^now:\s*/i.test(dossier.nowBadge || "")) {
      const replacement = dossier.nowBadge.replace(/^now:\s*/i, "").trim();
      thenQ = `${quoted} ${city} old photo OR vintage OR exterior`.trim();
      nowQ = `"${replacement}" ${city}`.trim();
    } else if (dossier.category === "school") {
      thenQ = `${quoted} ${city} vintage OR yearbook OR 1970s OR 1980s`.trim();
      nowQ = `${quoted} ${city} campus OR 2025 OR 2026`.trim();
    }

    const [thenRes, nowRes] = await Promise.allSettled([
      callSerperImages(thenQ, serperKey, 6),
      callSerperImages(nowQ, serperKey, 6)
    ]);

    const thenCandidates = filterImageCandidates(thenRes.status === "fulfilled" ? thenRes.value : []);
    const thenPhoto = thenCandidates[0] || null;
    const nowCandidates = filterImageCandidates(
      nowRes.status === "fulfilled" ? nowRes.value : [],
      thenPhoto?.imageUrl || ""
    );
    const nowPhoto = nowCandidates[0] || null;

    if (!thenPhoto && !nowPhoto) return null;
    return {
      thenPhoto,
      nowPhoto,
      thenCandidates,
      nowCandidates,
      thenIndex: 0,
      nowIndex: 0
    };
  }

  function updateDossierPhoto(dossier, slot, action) {
    const photos = { ...(dossier.photos || {}) };
    const photoKey = slot === "then" ? "thenPhoto" : "nowPhoto";
    const candKey = slot === "then" ? "thenCandidates" : "nowCandidates";
    const idxKey = slot === "then" ? "thenIndex" : "nowIndex";

    if (action === "verify" && photos[photoKey]) {
      photos[photoKey] = { ...photos[photoKey], verified: true };
    } else if (action === "reject") {
      const candidates = Array.isArray(photos[candKey]) ? photos[candKey] : [];
      const nextIdx = (photos[idxKey] || 0) + 1;
      if (nextIdx < candidates.length) {
        photos[idxKey] = nextIdx;
        photos[photoKey] = { ...candidates[nextIdx], verified: false };
      } else {
        photos[idxKey] = nextIdx;
        photos[photoKey] = null;
      }
    }

    const updated = { ...dossier, photos };
    saveToCache(updated);
    return updated;
  }

  async function loadPhotosForDossier(dossier) {
    const serperKey = getSerperKey();
    if (!serperKey) {
      throw new Error("Add your free Serper.dev key in the Engine tab to load live Then & Now photos.");
    }
    const photos = await fetchThenNowPhotos(dossier, serperKey);
    if (!photos) {
      throw new Error(`No public Then & Now photos were found for "${dossier.title}".`);
    }
    const updated = { ...dossier, photos };
    saveToCache(updated);
    return updated;
  }

  async function callSerper(q, serperKey, num = 10) {
    const response = await fetch("/api/serper", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ apiKey: serperKey, q, num })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || `Serper Google search failed (HTTP ${response.status})`);
    }
    return data;
  }

  async function runSerperPlusGemini(query, city, decade, apiKey, serperKey) {
    const cleanName = query.trim();
    const quoted = cleanName.includes(" ") ? `"${cleanName}"` : cleanName;
    const extra = [city, decade !== "Any Era" ? decade : ""].filter(Boolean).join(" ");
    // Also build a 2-word core name for 3+ word names (e.g. "Carmen Witsman García" -> "Carmen Witsman")
    const nameWords = cleanName.split(/\s+/);
    const shortQuoted = nameWords.length >= 3 ? `"${nameWords[0]} ${nameWords[1]}"` : quoted;

    const exactQ = [quoted, extra].filter(Boolean).join(" ");
    const profileQ = [shortQuoted, extra, "LinkedIn OR GitHub OR university OR award OR project OR career OR history"].filter(Boolean).join(" ");

    // Run exact + broader profile/project Google Searches via Serper in parallel
    const settledList = await Promise.allSettled([
      callSerper(exactQ, serperKey, 10),
      callSerper(profileQ, serperKey, 8)
    ]);

    const seenUrls = new Set();
    const results = [];
    const kgNotes = [];

    for (const s of settledList) {
      if (s.status !== "fulfilled") continue;
      const d = s.value;

      if (d.knowledgeGraph) {
        const kg = d.knowledgeGraph;
        const attrs = kg.attributes
          ? Object.entries(kg.attributes).map(([k, v]) => `${k}: ${v}`).join(" | ")
          : "";
        kgNotes.push(`GOOGLE KNOWLEDGE GRAPH: ${kg.title || ""} (${kg.type || ""}) — ${kg.description || ""} ${attrs}`);
      }
      if (d.answerBox && (d.answerBox.snippet || d.answerBox.answer)) {
        kgNotes.push(`GOOGLE ANSWER BOX: ${d.answerBox.answer || d.answerBox.snippet}`);
      }

      for (const r of d.organic || []) {
        const item = { title: r.title || "", url: r.link || "", content: [r.date, r.snippet].filter(Boolean).join(" — ") };
        if (item.url && !seenUrls.has(item.url) && isRelevantResult(item, query)) {
          seenUrls.add(item.url);
          results.push(item);
        }
      }
    }

    if (results.length === 0 && kgNotes.length === 0) {
      const firstErr = settledList.find((s) => s.status === "rejected")?.reason;
      if (firstErr) throw firstErr;
      throw new Error(`No verified Google results matched "${query}". Try adding a city/state or post it to Ask Locals!`);
    }

    const indexedResults = results.slice(0, 12);

    // Fetch actual full-page text for the top 5 non-LinkedIn-login pages so we get real depth (GitHub, articles, university pages, awards!)
    const fetchableUrls = indexedResults
      .map((r) => r.url)
      .filter((u) => u && !/linkedin\.com\/in\//i.test(u))
      .slice(0, 5);
    const fullPages = await fetchFullPages(fetchableUrls);

    const researchNotes = [
      kgNotes.length ? kgNotes.join("\n") : "",
      "GOOGLE SEARCH RESULTS & EXTRACTED PAGE CONTENT:",
      ...indexedResults.map((r, i) => {
        const pageText = fullPages[r.url] ? `\nFULL PAGE EXCERPT: ${fullPages[r.url]}` : "";
        return `[${i + 1}] ${r.title} (${r.url})\nSNIPPET: ${r.content}${pageText}`;
      })
    ]
      .filter(Boolean)
      .join("\n\n");

    const formatPrompt = buildFormatPrompt(query, city, decade, researchNotes);
    const formatData = await callGeminiModel("gemini-3.5-flash-lite", apiKey, formatPrompt, false);

    const rawText =
      formatData?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || "")
        .join("")
        .trim() || "";

    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("Google search succeeded, but formatting the card failed. Please try again.");
    }

    const parsed = JSON.parse(jsonMatch[0]);

    const citedIndices = Array.isArray(parsed.usedSourceIndices)
      ? parsed.usedSourceIndices
          .map((n) => parseInt(n, 10) - 1)
          .filter((idx) => idx >= 0 && idx < indexedResults.length)
      : [];

    const chosenResults = citedIndices.length > 0
      ? [...new Set(citedIndices)].map((idx) => indexedResults[idx])
      : indexedResults.slice(0, 5);

    const webSources = chosenResults.map((r) => ({
      title: r.title || r.url || "Google Result",
      uri: r.url || ""
    }));

    const dossier = {
      id: "live-" + normalize(parsed.title || query).replace(/\s+/g, "-") + "-" + Date.now(),
      queryAliases: [query],
      title: parsed.title || query,
      subtitle: parsed.subtitle || city || "Google Search Result",
      category: parsed.category || "place",
      categoryLabel: parsed.categoryLabel || "Live Dossier",
      status: parsed.status || "unknown",
      statusText: parsed.statusText || "Researched Live",
      nowBadge: parsed.nowBadge || "Google Verified",
      era: parsed.era || decade || "Archive",
      city: parsed.city || city || "Unknown",
      decade: parsed.decade || decade || "1990s",
      confidence: parsed.confidence || "High",
      sensitive: Boolean(parsed.sensitive),
      accentGradient: pickGradient(parsed.category, parsed.sensitive),
      emoji: parsed.emoji || "🔎",
      thenSnapshot: parsed.thenSnapshot || "Historical details gathered from Google search archives.",
      nowSnapshot: parsed.nowSnapshot || "Latest public status retrieved live from Google.",
      story: parsed.story || "",
      timeline: Array.isArray(parsed.timeline) ? parsed.timeline : [],
      highlights: Array.isArray(parsed.highlights) ? parsed.highlights : [],
      sources: webSources.length > 0 ? webSources : (parsed.sources || ["Google Search"]),
      isLive: true,
      usedWebSearch: true,
      sourceCount: webSources.length
    };

    // Fetch Then & Now photos via Serper Images (best-effort, non-blocking error)
    try {
      const photos = await fetchThenNowPhotos(dossier, serperKey);
      if (photos) dossier.photos = photos;
    } catch {}

    saveToCache(dossier);
    return dossier;
  }

  async function digDeeper(dossier) {
    const apiKey = getApiKey();
    const serperKey = getSerperKey();
    const tavilyKey = getTavilyKey();

    if (!apiKey || (!serperKey && !tavilyKey)) {
      throw new Error("Add your Gemini + Serper (or Tavily) API keys in the Engine tab to run Deep-Dive searches.");
    }

    const name = (dossier.title || "").trim();
    const quoted = name.includes(" ") ? `"${name}"` : name;
    const cityPart = dossier.city && dossier.city !== "Unknown" ? dossier.city : "";

    let deepQueries = [];
    if (dossier.category === "person") {
      deepQueries = [
        `${quoted} ${cityPart} jail OR inmate OR sentencing OR conviction OR prison OR "department of corrections"`.trim(),
        `${quoted} ${cityPart} court OR docket OR appeal OR arrest OR booking OR bond`.trim(),
        `${quoted} ${cityPart} business OR LLC OR sunbiz OR career OR military OR obituary OR news`.trim()
      ];
    } else {
      deepQueries = [
        `${quoted} ${cityPart} history OR founded OR opened OR closed OR owner OR replaced`.trim(),
        `${quoted} ${cityPart} news OR archive OR renovation OR memories OR reddit`.trim()
      ];
    }

    const existingUrls = new Set(
      (dossier.sources || [])
        .map((s) => (typeof s === "object" ? s.uri : ""))
        .filter(Boolean)
    );

    const seenUrls = new Set(existingUrls);
    const newResults = [];

    if (serperKey) {
      const settled = await Promise.allSettled(
        deepQueries.map((q) => callSerper(q, serperKey, 8))
      );
      for (const s of settled) {
        if (s.status !== "fulfilled") continue;
        for (const r of s.value.organic || []) {
          const item = {
            title: r.title || "",
            url: r.link || "",
            content: [r.date, r.snippet].filter(Boolean).join(" — ")
          };
          if (item.url && !seenUrls.has(item.url) && isRelevantResult(item, name)) {
            seenUrls.add(item.url);
            newResults.push(item);
          }
        }
      }
    } else {
      const settled = await Promise.allSettled(
        deepQueries.map((q) => callTavily(q, tavilyKey, 6))
      );
      for (const s of settled) {
        if (s.status !== "fulfilled") continue;
        for (const r of s.value.results || []) {
          const item = { title: r.title || "", url: r.url || "", content: r.content || "" };
          if (item.url && !seenUrls.has(item.url) && isRelevantResult(item, name)) {
            seenUrls.add(item.url);
            newResults.push(item);
          }
        }
      }
    }

    if (newResults.length === 0) {
      throw new Error(`No additional verified public records were found beyond what's already shown for "${name}".`);
    }

    const indexedNew = newResults.slice(0, 14);
    const deepPrompt = `You are expanding an existing "Whatever Happened To?" dossier with NEWLY DISCOVERED public web records.

EXISTING DOSSIER:
Title: ${dossier.title}
Subtitle: ${dossier.subtitle}
Existing Story: ${dossier.story}
Existing Timeline: ${JSON.stringify(dossier.timeline || [])}

NEWLY DISCOVERED SEARCH RESULTS:
${indexedNew.map((r, i) => `[${i + 1}] ${r.title} (${r.url})\n${r.content}`).join("\n\n")}

RULES:
- Merge the NEW verified facts with the existing dossier to create a much richer, fuller history.
- For a person: specifically summarize any verified earlier arrests, court dockets, appeals, sentencings, incarceration/jail/DOC inmate status, business filings (LLCs), career/military records, or older news articles found in the new results.
- Keep neutral journalistic phrasing ("charged with", "sentenced to [per court/DOC records]", "booked into [jail]"). Never invent facts or include private home addresses/phone numbers.
- Ignore any search result that is about a DIFFERENT person/place.
- Return ONLY valid JSON (no markdown fences) with this exact schema:
{
  "story": "Expanded 4-7 sentence comprehensive narrative combining past history and latest known status.",
  "timeline": [
    { "year": "Exact Year or Date", "event": "Specific verified milestone (chronological, oldest to newest)" }
  ],
  "deepDiveFindings": [
    { "label": "e.g. Jail / Custody Status, Past Court & Sentencing, Business / Career History, Earlier Archives", "detail": "Concrete verified summary from the new sources" }
  ],
  "highlights": ["Key highlight 1", "Key highlight 2", "Key highlight 3", "Key highlight 4"],
  "sensitive": ${Boolean(dossier.sensitive)},
  "usedSourceIndices": [1, 2, 3]
}`;

    const formatData = await callGeminiModel("gemini-3.5-flash-lite", apiKey, deepPrompt, false);
    const rawText =
      formatData?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || "")
        .join("")
        .trim() || "";

    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("Deep search found records, but formatting failed. Please try again.");
    }

    const parsed = JSON.parse(jsonMatch[0]);

    const citedIndices = Array.isArray(parsed.usedSourceIndices)
      ? parsed.usedSourceIndices
          .map((n) => parseInt(n, 10) - 1)
          .filter((idx) => idx >= 0 && idx < indexedNew.length)
      : [];

    const newSources = (citedIndices.length > 0
      ? [...new Set(citedIndices)].map((idx) => indexedNew[idx])
      : indexedNew.slice(0, 5)
    ).map((r) => ({ title: r.title || r.url, uri: r.url || "" }));

    const mergedSources = [...(dossier.sources || []), ...newSources];

    const updated = {
      ...dossier,
      story: parsed.story || dossier.story,
      timeline: Array.isArray(parsed.timeline) && parsed.timeline.length > 0 ? parsed.timeline : dossier.timeline,
      deepDiveFindings: Array.isArray(parsed.deepDiveFindings) ? parsed.deepDiveFindings : [],
      highlights: Array.isArray(parsed.highlights) && parsed.highlights.length > 0 ? parsed.highlights : dossier.highlights,
      sensitive: Boolean(parsed.sensitive || dossier.sensitive),
      sources: mergedSources,
      sourceCount: mergedSources.length,
      deepDived: true
    };

    saveToCache(updated);
    return updated;
  }

  async function testSerperKey(serperKey) {
    const clean = (serperKey || "").trim();
    if (!clean) throw new Error("Please paste a Serper API key first.");
    await callSerper("Choctawhatchee High School", clean, 1);
    return true;
  }

  async function testTavilyKey(tavilyKey) {
    const clean = (tavilyKey || "").trim();
    if (!clean) throw new Error("Please paste a Tavily API key first.");
    await callTavily("Choctawhatchee High School", clean, 1);
    return true;
  }

  async function testApiKey(apiKey) {
    const clean = (apiKey || "").trim();
    if (!clean) throw new Error("Please paste a Gemini API key first.");
    await callGeminiModel("gemini-3.5-flash-lite", clean, "Reply with OK.", false);
    return true;
  }

  async function search(query, city = "", decade = "Any Era") {
    const apiKey = getApiKey();
    const serperKey = getSerperKey();
    const tavilyKey = getTavilyKey();

    // 1. Check demo / cached match if no live keys
    const localMatch = findLocalMatch(query, city);
    if (localMatch && !apiKey) {
      await new Promise((r) => setTimeout(r, 950));
      return { dossier: localMatch, mode: "demo" };
    }

    // 2. Best path: Serper (Real Google Search index) + Free Gemini formatting
    if (apiKey && serperKey) {
      const liveDossier = await runSerperPlusGemini(query, city, decade, apiKey, serperKey);
      return { dossier: liveDossier, mode: "live" };
    }

    // 3. Secondary free path: Tavily live web search + Free Gemini formatting
    if (apiKey && tavilyKey) {
      const liveDossier = await runTavilyPlusGemini(query, city, decade, apiKey, tavilyKey);
      return { dossier: liveDossier, mode: "live" };
    }

    // 4. Fallback: Gemini native Google Search grounding (requires Gemini paid tier)
    if (apiKey) {
      const liveDossier = await runLiveGeminiSearch(query, city, decade, apiKey);
      return { dossier: liveDossier, mode: "live" };
    }

    // 5. No API key and not in demo set
    await new Promise((r) => setTimeout(r, 700));
    return {
      dossier: null,
      mode: "demo_miss",
      query,
      city,
      decade
    };
  }

  return {
    getApiKey,
    setApiKey,
    getSerperKey,
    setSerperKey,
    getTavilyKey,
    setTavilyKey,
    getCachedDossiers,
    testApiKey,
    testSerperKey,
    testTavilyKey,
    loadPhotosForDossier,
    updateDossierPhoto,
    digDeeper,
    search
  };
})();
