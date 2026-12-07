// Main UI controller for "Whatever Happened To?" Mobile Prototype

(function () {
  const STORAGE_SAVED = "wht_saved_ids_v1";
  const STORAGE_MYSTERIES = "wht_mysteries_v1";
  const STORAGE_CREDITS = "wht_free_credits_v1";
  const STORAGE_PRO = "wht_is_pro_v1";

  let activeCategory = "all";
  let currentDossier = null;
  let lastMissedSearch = null;

  // DOM refs
  const searchForm = document.getElementById("searchForm");
  const searchInput = document.getElementById("searchInput");
  const cityInput = document.getElementById("cityInput");
  const decadeSelect = document.getElementById("decadeSelect");
  const clearSearchBtn = document.getElementById("clearSearchBtn");
  const dailyFeedList = document.getElementById("dailyFeedList");
  const savedList = document.getElementById("savedList");
  const mysteryList = document.getElementById("mysteryList");

  const dossierScreen = document.getElementById("dossierScreen");
  const dossierBody = document.getElementById("dossierBody");
  const dossierTopLabel = document.getElementById("dossierTopLabel");
  const bookmarkDossierBtn = document.getElementById("bookmarkDossierBtn");

  const loadingOverlay = document.getElementById("loadingOverlay");
  const loadingTitle = document.getElementById("loadingTitle");
  const loadingStep = document.getElementById("loadingStep");

  const shareModal = document.getElementById("shareModal");
  const shareCanvas = document.getElementById("shareCanvas");
  const demoMissModal = document.getElementById("demoMissModal");
  const demoMissText = document.getElementById("demoMissText");
  const errorModal = document.getElementById("errorModal");
  const errorModalText = document.getElementById("errorModalText");
  const paywallModal = document.getElementById("paywallModal");

  const creditsBtn = document.getElementById("creditsBtn");
  const creditsLabel = document.getElementById("creditsLabel");
  const engineStatusDot = document.getElementById("engineStatusDot");

  const geminiKeyInput = document.getElementById("geminiKeyInput");
  const serperKeyInput = document.getElementById("serperKeyInput");
  const tavilyKeyInput = document.getElementById("tavilyKeyInput");
  const settingsEngineStatus = document.getElementById("settingsEngineStatus");
  const settingsModeBadge = document.getElementById("settingsModeBadge");
  const keyFeedback = document.getElementById("keyFeedback");
  const serperFeedback = document.getElementById("serperFeedback");
  const tavilyFeedback = document.getElementById("tavilyFeedback");
  const toastEl = document.getElementById("toast");

  // State helpers
  function getAllDossiers() {
    const cached = window.WHTEngine.getCachedDossiers();
    const seen = new Set();
    const merged = [];
    for (const d of [...cached, ...window.WHT_DEMO_DOSSIERS]) {
      if (!seen.has(d.id)) {
        seen.add(d.id);
        merged.push(d);
      }
    }
    return merged;
  }

  function getSavedIds() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_SAVED) || "[]");
    } catch {
      return [];
    }
  }

  function toggleSaved(id) {
    const ids = getSavedIds();
    const idx = ids.indexOf(id);
    if (idx >= 0) {
      ids.splice(idx, 1);
      showToast("Removed from Vault");
    } else {
      ids.unshift(id);
      showToast("Saved to Vault");
    }
    localStorage.setItem(STORAGE_SAVED, JSON.stringify(ids));
    renderSaved();
    if (currentDossier && currentDossier.id === id) {
      bookmarkDossierBtn.classList.toggle("bookmarked", idx < 0);
    }
  }

  function getMysteries() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_MYSTERIES) || "null");
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch {}
    return window.WHT_INITIAL_MYSTERIES;
  }

  function saveMysteries(list) {
    localStorage.setItem(STORAGE_MYSTERIES, JSON.stringify(list));
  }

  function isPro() {
    return true; // Unlimited during testing
  }

  function getCredits() {
    const val = localStorage.getItem(STORAGE_CREDITS);
    return val === null ? 3 : parseInt(val, 10);
  }

  function setCredits(n) {
    localStorage.setItem(STORAGE_CREDITS, String(Math.max(0, n)));
    updateHeaderStatus();
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove("hidden");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toastEl.classList.add("hidden"), 2300);
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Header & Settings Sync
  function updateHeaderStatus() {
    const hasKey = Boolean(window.WHTEngine.getApiKey());
    const hasSerper = Boolean(window.WHTEngine.getSerperKey());
    const hasTavily = Boolean(window.WHTEngine.getTavilyKey());
    engineStatusDot.classList.toggle("live", hasKey && (hasSerper || hasTavily));

    if (hasKey && hasSerper) {
      creditsLabel.textContent = "GOOGLE · Live";
      settingsEngineStatus.textContent = "Serper (Real Google Index) + Free Gemini Active";
      settingsModeBadge.textContent = "GOOGLE";
      settingsModeBadge.classList.add("live");
    } else if (hasKey && hasTavily) {
      creditsLabel.textContent = "TAVILY · Live";
      settingsEngineStatus.textContent = "Tavily Web Search + Free Gemini Active";
      settingsModeBadge.textContent = "LIVE";
      settingsModeBadge.classList.add("live");
    } else if (hasKey) {
      creditsLabel.textContent = "Add Search Key";
      settingsEngineStatus.textContent = "Gemini connected — add Serper key for Google search";
      settingsModeBadge.textContent = "PARTIAL";
      settingsModeBadge.classList.remove("live");
    } else {
      creditsLabel.textContent = "DEMO · Unlimited";
      settingsEngineStatus.textContent = "Demo Mode (5 built-in dossiers)";
      settingsModeBadge.textContent = "DEMO";
      settingsModeBadge.classList.remove("live");
    }
  }

  // Tab Navigation
  function switchTab(tabName) {
    document.querySelectorAll(".tab-view").forEach((el) => {
      el.classList.toggle("active", el.id === `tab-${tabName}`);
    });
    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName);
    });
    document.getElementById("appMain").scrollTop = 0;
  }

  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  // Render Feed Cards
  function createCardHtml(d) {
    return `
      <article class="dossier-card" data-id="${escapeHtml(d.id)}">
        <div class="card-top">
          <div class="card-emoji" style="background: ${d.accentGradient}">${d.emoji || "🔎"}</div>
          <div class="card-meta">
            <h3 class="card-title">${escapeHtml(d.title)}</h3>
            <p class="card-subtitle">${escapeHtml(d.subtitle)}</p>
          </div>
          <span class="status-badge status-${escapeHtml(d.status)}">${escapeHtml(d.statusText)}</span>
        </div>
        <p class="card-snippet">${escapeHtml(d.nowSnapshot)}</p>
        <div class="card-footer">
          <span>${escapeHtml(d.categoryLabel)} · ${escapeHtml(d.era)}</span>
          <span>${escapeHtml(d.nowBadge)} →</span>
        </div>
      </article>
    `;
  }

  function renderDailyFeed() {
    const all = getAllDossiers();
    const filtered = activeCategory === "all"
      ? all
      : all.filter((d) => d.category === activeCategory);

    if (filtered.length === 0) {
      dailyFeedList.innerHTML = `<div class="empty-state">No dossiers in this category yet.</div>`;
      return;
    }

    dailyFeedList.innerHTML = filtered.map(createCardHtml).join("");
    dailyFeedList.querySelectorAll(".dossier-card").forEach((card) => {
      card.addEventListener("click", () => {
        const found = getAllDossiers().find((d) => d.id === card.dataset.id);
        if (found) openDossier(found);
      });
    });
  }

  function renderSaved() {
    const savedIds = getSavedIds();
    const all = getAllDossiers();
    const items = savedIds.map((id) => all.find((d) => d.id === id)).filter(Boolean);

    if (items.length === 0) {
      savedList.innerHTML = `
        <div class="empty-state">
          <div style="font-size:32px;margin-bottom:8px;">🔖</div>
          No saved dossiers yet.<br/>Open any story and tap the bookmark icon to keep it here.
        </div>`;
      return;
    }

    savedList.innerHTML = items.map(createCardHtml).join("");
    savedList.querySelectorAll(".dossier-card").forEach((card) => {
      card.addEventListener("click", () => {
        const found = getAllDossiers().find((d) => d.id === card.dataset.id);
        if (found) openDossier(found);
      });
    });
  }

  // Open Dossier Detail Screen
  function openDossier(d) {
    currentDossier = d;
    dossierTopLabel.textContent = d.categoryLabel || "Dossier";
    const isSaved = getSavedIds().includes(d.id);
    bookmarkDossierBtn.classList.toggle("bookmarked", isSaved);

    const guardrailHtml = d.sensitive || d.category === "person"
      ? `
        <div class="guardrail-box">
          <strong>🛡️ Privacy &amp; Accuracy Guardrails Active</strong>
          Only public news and public state records are summarized. Private home addresses and phone numbers are excluded. Charges are allegations unless convicted.
          ${d.sensitive ? "<br/><em>Viral social card export is disabled for sensitive personal records.</em>" : ""}
        </div>`
      : "";

    const timelineHtml = (d.timeline || [])
      .map(
        (t) => `
          <div class="timeline-item">
            <div class="timeline-year">${escapeHtml(t.year)}</div>
            <div class="timeline-event">${escapeHtml(t.event)}</div>
          </div>`
      )
      .join("");

    const highlightsHtml = (d.highlights || []).length
      ? `
        <div class="detail-card">
          <h3>Key Highlights</h3>
          <ul class="highlight-list">
            ${d.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}
          </ul>
        </div>`
      : "";

    const deepDiveHtml = (d.deepDiveFindings || []).length
      ? `
        <div class="detail-card" style="border-color: var(--accent); background: #FFFBF8;">
          <h3>🔎 Deep-Dive Findings</h3>
          ${d.deepDiveFindings
            .map(
              (f) => `
                <div style="margin-bottom: 10px;">
                  <div style="font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; color: var(--accent); margin-bottom: 2px;">
                    ${escapeHtml(f.label)}
                  </div>
                  <div style="font-size: 13.5px; line-height: 1.48; color: var(--ink);">
                    ${escapeHtml(f.detail)}
                  </div>
                </div>`
            )
            .join("")}
        </div>`
      : "";

    function renderPhotoTile(photo, slot, emptyText) {
      if (!photo) {
        return `<div class="photo-tile"><div class="photo-frame" style="display:flex;align-items:center;justify-content:center;text-align:center;padding:8px;font-size:11.5px;color:var(--ink-muted);">${emptyText}</div></div>`;
      }
      const label = slot === "then" ? "THEN" : "NOW";
      return `
        <div class="photo-tile">
          <a class="photo-frame" href="${escapeHtml(photo.link)}" target="_blank" rel="noopener noreferrer">
            <img src="${escapeHtml(photo.thumbnailUrl || photo.imageUrl)}" alt="${label} photo" onerror="this.src='${escapeHtml(photo.imageUrl)}'; this.onerror=null;" />
            <span class="photo-badge ${slot === "now" ? "now" : ""}">${label}</span>
            ${photo.verified ? `<span class="photo-badge verified">✓</span>` : ""}
          </a>
          <a class="photo-credit" href="${escapeHtml(photo.link)}" target="_blank" rel="noopener noreferrer">${escapeHtml(photo.source)} ↗</a>
          <div class="photo-verify-row">
            <button type="button" class="photo-vbtn verify ${photo.verified ? "active" : ""}" data-slot="${slot}" data-action="verify">${photo.verified ? "✓ Verified" : "✓ Match"}</button>
            <button type="button" class="photo-vbtn reject" data-slot="${slot}" data-action="reject">✕ Wrong</button>
          </div>
        </div>`;
    }

    const hasPhotos = Boolean(d.photos);
    const photoStripHtml = hasPhotos
      ? `
        <div class="photo-strip-card">
          <div class="photo-strip-grid">
            ${renderPhotoTile(d.photos.thenPhoto, "then", "No verified 'Then' photo")}
            ${renderPhotoTile(d.photos.nowPhoto, "now", "No verified 'Now' photo")}
          </div>
          <p class="photo-disclaimer">Tap <strong>✓ Match</strong> to confirm a photo, or <strong>✕ Wrong</strong> to try the next candidate or hide it.</p>
        </div>`
      : `<button class="secondary-btn" id="loadPhotosBtn" type="button" style="margin-bottom: 14px;">📸 Find "Then &amp; Now" Photos</button>`;

    const digDeeperLabel = d.category === "person"
      ? (d.deepDived ? "✓ Deep-Dive Complete · Run Again" : "🔎 More Information (Past History, Court, Jail & Sentencing)")
      : (d.deepDived ? "✓ Deep-Dive Complete · Run Again" : "🔎 More Information (Deep Archive & History Scan)");

    const shareButtonHtml = d.sensitive
      ? `<button class="secondary-btn" id="disputeBtn" type="button">Request Removal / Report Inaccuracy</button>`
      : `<button class="primary-btn" id="openShareCardBtn" type="button">📤 Share "Then vs. Now" Card</button>`;

    dossierBody.innerHTML = `
      <div class="dossier-hero" style="background: ${d.accentGradient}">
        <div class="dossier-hero-top">
          <span class="dossier-hero-emoji">${d.emoji || "🔎"}</span>
          <span class="dossier-hero-pill">${escapeHtml(d.statusText)}</span>
        </div>
        <h1>${escapeHtml(d.title)}</h1>
        <p class="dossier-hero-sub">${escapeHtml(d.subtitle)}</p>
        <div class="dossier-hero-badges">
          <span class="hero-mini-badge">${escapeHtml(d.era)}</span>
          <span class="hero-mini-badge">${escapeHtml(d.nowBadge)}</span>
          ${d.isLive ? `<span class="hero-mini-badge">${d.usedWebSearch ? `🌐 Google Search (${d.sourceCount} sources)` : "⚡ Live Search"}</span>` : ""}
        </div>
      </div>

      ${guardrailHtml}

      <button class="primary-btn dig-deeper-trigger" type="button" style="background: var(--accent); margin-bottom: 14px;">${digDeeperLabel}</button>

      ${photoStripHtml}

      <div class="then-now-grid">
        <div class="tn-box">
          <div class="tn-label then">THEN</div>
          <p class="tn-text">${escapeHtml(d.thenSnapshot)}</p>
        </div>
        <div class="tn-box">
          <div class="tn-label now">NOW</div>
          <p class="tn-text">${escapeHtml(d.nowSnapshot)}</p>
        </div>
      </div>

      <div class="detail-card">
        <h3>The Story</h3>
        <p class="detail-story">${escapeHtml(d.story)}</p>
      </div>

      ${deepDiveHtml}

      ${timelineHtml ? `
        <div class="detail-card">
          <h3>Timeline</h3>
          <div class="timeline">${timelineHtml}</div>
        </div>` : ""}

      ${highlightsHtml}

      <div class="detail-card">
        <h3>Sources</h3>
        <div class="source-pills">
          ${(d.sources || []).map((s) => {
            if (typeof s === "object" && s !== null) {
              return s.uri
                ? `<a class="source-pill" href="${escapeHtml(s.uri)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;color:var(--accent);">${escapeHtml(s.title)} ↗</a>`
                : `<span class="source-pill">${escapeHtml(s.title)}</span>`;
            }
            return `<span class="source-pill">${escapeHtml(s)}</span>`;
          }).join("")}
        </div>
      </div>

      <div class="dossier-actions">
        <button class="primary-btn dig-deeper-trigger" type="button" style="background: var(--accent);">${digDeeperLabel}</button>
        ${shareButtonHtml}
        <button class="secondary-btn" id="askLocalsDossierBtn" type="button">💬 Ask Locals / Add a Memory</button>
      </div>
    `;

    dossierBody.querySelectorAll(".photo-vbtn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const slot = btn.dataset.slot;
        const action = btn.dataset.action;
        const updated = window.WHTEngine.updateDossierPhoto(d, slot, action);
        renderDailyFeed();
        renderSaved();
        openDossier(updated);
        showToast(action === "verify" ? "Photo marked as verified!" : "Swapped / removed wrong photo");
      });
    });

    const loadPhotosBtn = document.getElementById("loadPhotosBtn");
    if (loadPhotosBtn) {
      loadPhotosBtn.addEventListener("click", async () => {
        loadingTitle.textContent = `Finding photos for "${d.title}"...`;
        loadingStep.textContent = "Searching Google Images for vintage & recent photos...";
        loadingOverlay.classList.remove("hidden");
        try {
          const updated = await window.WHTEngine.loadPhotosForDossier(d);
          loadingOverlay.classList.add("hidden");
          renderDailyFeed();
          renderSaved();
          openDossier(updated);
          showToast("Loaded Then & Now photos!");
        } catch (err) {
          loadingOverlay.classList.add("hidden");
          errorModalText.textContent = err.message || "Could not load photos.";
          errorModal.classList.remove("hidden");
        }
      });
    }

    dossierBody.querySelectorAll(".dig-deeper-trigger").forEach((digBtn) => {
      digBtn.addEventListener("click", async () => {
        loadingTitle.textContent = `Digging deeper on "${d.title}"...`;
        loadingStep.textContent = d.category === "person"
          ? "Checking court dockets, jail/DOC records, business filings & older news..."
          : "Scanning deeper historical archives, news & local records...";
        loadingOverlay.classList.remove("hidden");
        try {
          const updated = await window.WHTEngine.digDeeper(d);
          loadingOverlay.classList.add("hidden");
          renderDailyFeed();
          renderSaved();
          openDossier(updated);
          showToast("Deep-dive findings added!");
        } catch (err) {
          loadingOverlay.classList.add("hidden");
          errorModalText.textContent = err.message || "Deep-dive search failed.";
          errorModal.classList.remove("hidden");
        }
      });
    });

    const shareBtn = document.getElementById("openShareCardBtn");
    if (shareBtn) {
      shareBtn.addEventListener("click", () => openShareModal(d));
    }

    const disputeBtn = document.getElementById("disputeBtn");
    if (disputeBtn) {
      disputeBtn.addEventListener("click", () => showToast("Removal/dispute flow would open here"));
    }

    document.getElementById("askLocalsDossierBtn").addEventListener("click", () => {
      closeDossier();
      switchTab("locals");
      openMysteryComposer(`Anyone have memories or updates about ${d.title}?`, d.city || "", d.decade || "1990s");
    });

    dossierBody.scrollTop = 0;
    dossierScreen.classList.remove("hidden");
  }

  function closeDossier() {
    dossierScreen.classList.add("hidden");
  }

  document.getElementById("closeDossierBtn").addEventListener("click", closeDossier);
  bookmarkDossierBtn.addEventListener("click", () => {
    if (currentDossier) toggleSaved(currentDossier.id);
  });

  // Search Flow
  async function performSearch(query, city, decade) {
    const cleanQ = (query || "").trim();
    if (!cleanQ) return;

    if (!isPro() && getCredits() <= 0) {
      paywallModal.classList.remove("hidden");
      return;
    }

    loadingTitle.textContent = `Searching "${cleanQ}"...`;
    const steps = [
      "Scanning public archives & local news...",
      "Checking current business & place status...",
      "Building 'Then vs. Now' timeline..."
    ];
    let stepIdx = 0;
    loadingStep.textContent = steps[0];
    loadingOverlay.classList.remove("hidden");
    const stepTimer = setInterval(() => {
      stepIdx = (stepIdx + 1) % steps.length;
      loadingStep.textContent = steps[stepIdx];
    }, 850);

    try {
      const result = await window.WHTEngine.search(cleanQ, city, decade);
      clearInterval(stepTimer);
      loadingOverlay.classList.add("hidden");

      if (result.dossier) {
        if (!isPro()) setCredits(getCredits() - 1);
        renderDailyFeed();
        openDossier(result.dossier);
        if (result.warning) {
          showToast("Live key failed; showed cached dossier");
        }
      } else if (result.mode === "demo_miss") {
        lastMissedSearch = { query: cleanQ, city, decade };
        demoMissText.textContent = `"${cleanQ}" isn't in the 5 pre-loaded demo dossiers. Add a Gemini API key in Engine settings to search the live web for anything—or post it to Ask Locals!`;
        demoMissModal.classList.remove("hidden");
      }
    } catch (err) {
      clearInterval(stepTimer);
      loadingOverlay.classList.add("hidden");
      errorModalText.textContent = err.message || "Search failed. Please check your API key and internet connection.";
      errorModal.classList.remove("hidden");
    }
  }

  searchForm.addEventListener("submit", (e) => {
    e.preventDefault();
    performSearch(searchInput.value, cityInput.value, decadeSelect.value);
  });

  searchInput.addEventListener("input", () => {
    clearSearchBtn.classList.toggle("hidden", !searchInput.value);
  });

  clearSearchBtn.addEventListener("click", () => {
    searchInput.value = "";
    clearSearchBtn.classList.add("hidden");
    searchInput.focus();
  });

  // Quick Chips
  document.querySelectorAll("#quickChips .chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      searchInput.value = chip.dataset.query;
      cityInput.value = chip.dataset.city || "";
      clearSearchBtn.classList.remove("hidden");
      performSearch(chip.dataset.query, chip.dataset.city || "", decadeSelect.value);
    });
  });

  // Category Filters
  document.querySelectorAll("#categoryPills .cat-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      activeCategory = pill.dataset.cat;
      document.querySelectorAll("#categoryPills .cat-pill").forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      renderDailyFeed();
    });
  });

  // Shareable Canvas Card Generator
  function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    const words = String(text || "").split(/\s+/);
    let line = "";
    let lines = 0;
    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + " ";
      if (ctx.measureText(testLine).width > maxWidth && n > 0) {
        lines++;
        if (lines >= maxLines) {
          ctx.fillText(line.trim() + "…", x, y);
          return y + lineHeight;
        }
        ctx.fillText(line.trim(), x, y);
        line = words[n] + " ";
        y += lineHeight;
      } else {
        line = testLine;
      }
    }
    if (line.trim()) {
      ctx.fillText(line.trim(), x, y);
      y += lineHeight;
    }
    return y;
  }

  function renderShareCard(d) {
    const ctx = shareCanvas.getContext("2d");
    const W = shareCanvas.width;
    const H = shareCanvas.height;

    // Background
    const grad = ctx.createLinearGradient(0, 0, W, H);
    if (d.category === "school") {
      grad.addColorStop(0, "#0F766E");
      grad.addColorStop(1, "#064E3B");
    } else if (d.category === "popculture") {
      grad.addColorStop(0, "#4F46E5");
      grad.addColorStop(1, "#1E1B4B");
    } else {
      grad.addColorStop(0, "#D95D39");
      grad.addColorStop(1, "#7F1D1D");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtle paper card container
    ctx.fillStyle = "#FAF7F2";
    ctx.beginPath();
    ctx.roundRect(44, 120, W - 88, H - 220, 34);
    ctx.fill();

    // Top app watermark
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.font = "700 26px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("WHATEVER HAPPENED TO?", 48, 78);

    // Emoji & Status
    ctx.font = "64px sans-serif";
    ctx.fillText(d.emoji || "🔎", 80, 215);

    ctx.fillStyle = "#D95D39";
    ctx.font = "800 22px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText((d.statusText || "").toUpperCase(), 170, 200);

    // Title
    ctx.fillStyle = "#181512";
    ctx.font = "700 44px Georgia, serif";
    let y = wrapCanvasText(ctx, d.title, 80, 290, W - 160, 52, 2);

    ctx.fillStyle = "#665E55";
    ctx.font = "500 22px 'Plus Jakarta Sans', sans-serif";
    y = wrapCanvasText(ctx, d.subtitle, 80, y + 6, W - 160, 30, 2);

    // THEN box
    y += 28;
    ctx.fillStyle = "#EFEAE2";
    ctx.beginPath();
    ctx.roundRect(76, y, W - 152, 205, 22);
    ctx.fill();

    ctx.fillStyle = "#665E55";
    ctx.font = "800 18px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("THEN", 104, y + 40);

    ctx.fillStyle = "#181512";
    ctx.font = "500 23px 'Plus Jakarta Sans', sans-serif";
    wrapCanvasText(ctx, d.thenSnapshot, 104, y + 78, W - 208, 32, 4);

    // NOW box
    y += 225;
    ctx.fillStyle = "#FFF4F0";
    ctx.beginPath();
    ctx.roundRect(76, y, W - 152, 205, 22);
    ctx.fill();

    ctx.fillStyle = "#D95D39";
    ctx.font = "800 18px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("NOW", 104, y + 40);

    ctx.fillStyle = "#181512";
    ctx.font = "600 23px 'Plus Jakarta Sans', sans-serif";
    wrapCanvasText(ctx, d.nowSnapshot, 104, y + 78, W - 208, 32, 4);

    // Footer CTA
    ctx.fillStyle = "rgba(255,255,255,0.88)";
    ctx.font = "600 22px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("Look up your hometown on Whatever Happened To?", 82, H - 46);
  }

  function openShareModal(d) {
    renderShareCard(d);
    shareModal.classList.remove("hidden");
  }

  document.getElementById("closeShareBtn").addEventListener("click", () => {
    shareModal.classList.add("hidden");
  });

  document.getElementById("downloadShareBtn").addEventListener("click", () => {
    const link = document.createElement("a");
    link.download = `${(currentDossier?.id || "story")}-then-vs-now.png`;
    link.href = shareCanvas.toDataURL("image/png");
    link.click();
    showToast("Downloaded PNG story card!");
  });

  // Demo Miss Modal
  document.getElementById("closeDemoMissBtn").addEventListener("click", () => {
    demoMissModal.classList.add("hidden");
  });

  document.getElementById("goSettingsForKeyBtn").addEventListener("click", () => {
    demoMissModal.classList.add("hidden");
    switchTab("settings");
    geminiKeyInput.focus();
  });

  document.getElementById("askLocalsFromMissBtn").addEventListener("click", () => {
    demoMissModal.classList.add("hidden");
    switchTab("locals");
    if (lastMissedSearch) {
      openMysteryComposer(
        `Whatever happened to ${lastMissedSearch.query}?`,
        lastMissedSearch.city || "",
        lastMissedSearch.decade !== "Any Era" ? lastMissedSearch.decade : "1990s"
      );
    }
  });

  // Locals / Community Mystery Board
  const mysteryForm = document.getElementById("mysteryForm");
  const mysteryQuestion = document.getElementById("mysteryQuestion");
  const mysteryCity = document.getElementById("mysteryCity");
  const mysteryDecade = document.getElementById("mysteryDecade");

  function openMysteryComposer(q = "", city = "", decade = "1990s") {
    mysteryQuestion.value = q;
    mysteryCity.value = city;
    if ([...mysteryDecade.options].some((o) => o.value === decade)) {
      mysteryDecade.value = decade;
    }
    mysteryForm.classList.remove("hidden");
    mysteryQuestion.focus();
  }

  document.getElementById("newMysteryBtn").addEventListener("click", () => {
    mysteryForm.classList.toggle("hidden");
    if (!mysteryForm.classList.contains("hidden")) mysteryQuestion.focus();
  });

  document.getElementById("cancelMysteryBtn").addEventListener("click", () => {
    mysteryForm.classList.add("hidden");
  });

  mysteryForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const list = getMysteries();
    list.unshift({
      id: "m-" + Date.now(),
      question: mysteryQuestion.value.trim(),
      city: mysteryCity.value.trim(),
      decade: mysteryDecade.value,
      author: "You",
      timeAgo: "Just now",
      status: "Open",
      replies: []
    });
    saveMysteries(list);
    mysteryForm.reset();
    mysteryForm.classList.add("hidden");
    renderMysteries();
    showToast("Posted to Ask Locals!");
  });

  function renderMysteries() {
    const list = getMysteries();
    mysteryList.innerHTML = list
      .map(
        (m) => `
        <article class="mystery-card" data-mid="${escapeHtml(m.id)}">
          <div class="mystery-meta">
            <span>📍 ${escapeHtml(m.city)} · ${escapeHtml(m.decade)}</span>
            <span>${escapeHtml(m.author)} · ${escapeHtml(m.timeAgo)}</span>
          </div>
          <h3 class="mystery-q">${escapeHtml(m.question)}</h3>
          ${(m.replies || [])
            .map(
              (r) => `
              <div class="reply-box">
                <div class="reply-author">${escapeHtml(r.author)} · ${escapeHtml(r.timeAgo)}</div>
                <div>${escapeHtml(r.text)}</div>
              </div>`
            )
            .join("")}
          <form class="reply-form" data-mid="${escapeHtml(m.id)}">
            <input type="text" placeholder="Share a memory or answer..." required />
            <button type="submit">Reply</button>
          </form>
        </article>`
      )
      .join("");

    mysteryList.querySelectorAll(".reply-form").forEach((form) => {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const input = form.querySelector("input");
        const text = input.value.trim();
        if (!text) return;
        const all = getMysteries();
        const target = all.find((x) => x.id === form.dataset.mid);
        if (target) {
          target.replies = target.replies || [];
          target.replies.push({ author: "You", timeAgo: "Just now", text });
          target.status = "Answered";
          saveMysteries(all);
          renderMysteries();
          showToast("Memory added!");
        }
      });
    });
  }

  // Paywall
  creditsBtn.addEventListener("click", () => paywallModal.classList.remove("hidden"));
  document.getElementById("openPaywallBtn").addEventListener("click", () => paywallModal.classList.remove("hidden"));
  document.getElementById("closePaywallBtn").addEventListener("click", () => paywallModal.classList.add("hidden"));

  document.querySelectorAll(".plan-card").forEach((card) => {
    card.addEventListener("click", () => {
      document.querySelectorAll(".plan-card").forEach((c) => c.classList.remove("selected"));
      card.classList.add("selected");
    });
  });

  document.getElementById("unlockDemoProBtn").addEventListener("click", () => {
    localStorage.setItem(STORAGE_PRO, "true");
    paywallModal.classList.add("hidden");
    updateHeaderStatus();
    showToast("Pro unlocked (Demo Mode)!");
  });

  document.getElementById("closeErrorBtn").addEventListener("click", () => {
    errorModal.classList.add("hidden");
  });
  document.getElementById("errorDismissBtn").addEventListener("click", () => {
    errorModal.classList.add("hidden");
  });
  document.getElementById("errorGoSettingsBtn").addEventListener("click", () => {
    errorModal.classList.add("hidden");
    switchTab("settings");
    geminiKeyInput.focus();
  });

  // Settings
  geminiKeyInput.value = window.WHTEngine.getApiKey();
  serperKeyInput.value = window.WHTEngine.getSerperKey();
  tavilyKeyInput.value = window.WHTEngine.getTavilyKey();

  document.getElementById("saveSerperBtn").addEventListener("click", () => {
    window.WHTEngine.setSerperKey(serperKeyInput.value);
    updateHeaderStatus();
    serperFeedback.style.color = "var(--green)";
    serperFeedback.textContent = window.WHTEngine.getSerperKey()
      ? "✓ Serper (Google Search) key saved!"
      : "Serper key cleared.";
    serperFeedback.classList.remove("hidden");
    showToast("Serper key saved");
  });

  document.getElementById("testSerperBtn").addEventListener("click", async () => {
    const key = serperKeyInput.value.trim();
    serperFeedback.style.color = "var(--ink-muted)";
    serperFeedback.textContent = "Testing live Google Search via Serper...";
    serperFeedback.classList.remove("hidden");
    try {
      await window.WHTEngine.testSerperKey(key);
      window.WHTEngine.setSerperKey(key);
      updateHeaderStatus();
      serperFeedback.style.color = "var(--green)";
      serperFeedback.textContent = "✓ Live Google Search via Serper succeeded!";
    } catch (err) {
      serperFeedback.style.color = "var(--red)";
      serperFeedback.textContent = "✕ " + (err.message || "Serper test failed");
    }
  });

  document.getElementById("saveTavilyBtn").addEventListener("click", () => {
    window.WHTEngine.setTavilyKey(tavilyKeyInput.value);
    updateHeaderStatus();
    tavilyFeedback.style.color = "var(--green)";
    tavilyFeedback.textContent = window.WHTEngine.getTavilyKey()
      ? "✓ Tavily key saved! Live web search is ready."
      : "Tavily key cleared.";
    tavilyFeedback.classList.remove("hidden");
    showToast("Tavily key saved");
  });

  document.getElementById("testTavilyBtn").addEventListener("click", async () => {
    const key = tavilyKeyInput.value.trim();
    tavilyFeedback.style.color = "var(--ink-muted)";
    tavilyFeedback.textContent = "Testing live Tavily web search...";
    tavilyFeedback.classList.remove("hidden");
    try {
      await window.WHTEngine.testTavilyKey(key);
      window.WHTEngine.setTavilyKey(key);
      updateHeaderStatus();
      tavilyFeedback.style.color = "var(--green)";
      tavilyFeedback.textContent = "✓ Tavily live search succeeded!";
    } catch (err) {
      tavilyFeedback.style.color = "var(--red)";
      tavilyFeedback.textContent = "✕ " + (err.message || "Tavily test failed");
    }
  });

  document.getElementById("testKeyBtn").addEventListener("click", async () => {
    const key = geminiKeyInput.value.trim();
    keyFeedback.style.color = "var(--ink-muted)";
    keyFeedback.textContent = "Testing connection to Gemini...";
    keyFeedback.classList.remove("hidden");
    try {
      await window.WHTEngine.testApiKey(key);
      window.WHTEngine.setApiKey(key);
      updateHeaderStatus();
      keyFeedback.style.color = "var(--green)";
      keyFeedback.textContent = "✓ Connection succeeded! Live search is ready.";
    } catch (err) {
      keyFeedback.style.color = "var(--red)";
      keyFeedback.textContent = "✕ " + (err.message || "Key test failed");
    }
  });

  document.getElementById("saveKeyBtn").addEventListener("click", () => {
    window.WHTEngine.setApiKey(geminiKeyInput.value);
    updateHeaderStatus();
    keyFeedback.textContent = window.WHTEngine.getApiKey()
      ? "✓ Live Gemini + Google Search enabled!"
      : "Switched back to Demo Mode.";
    keyFeedback.classList.remove("hidden");
    showToast("Engine settings saved");
  });

  document.getElementById("clearKeyBtn").addEventListener("click", () => {
    geminiKeyInput.value = "";
    window.WHTEngine.setApiKey("");
    updateHeaderStatus();
    keyFeedback.textContent = "Using Demo Mode (5 built-in dossiers).";
    keyFeedback.classList.remove("hidden");
    showToast("Switched to Demo Mode");
  });

  document.getElementById("resetCreditsBtn").addEventListener("click", () => {
    localStorage.removeItem(STORAGE_PRO);
    setCredits(3);
    showToast("Reset to 3 free searches");
  });

  // Boot
  updateHeaderStatus();
  renderDailyFeed();
  renderSaved();
  renderMysteries();
})();
