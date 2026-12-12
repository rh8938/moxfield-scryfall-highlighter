(function () {
  const TOOLBAR_ID = "moxfield-scryfall-toolbar";
  const STYLE_ID = "moxfield-scryfall-highlight-styles";
  const HIGHLIGHT_CLASS = "msf-card-highlighted";

  let activeMatchedSet = new Set();
  let activeQuery = "";
  let currentDeckId = null;

  function normalizeCardName(name) {
    return name
      .split(" // ")[0]
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[’']/g, "'")
      .trim()
      .toLowerCase();
  }

  function getDeckIdFromUrl() {
    const match = window.location.pathname.match(/^\/decks\/([a-zA-Z0-9_-]+)/);
    return match ? match[1] : null;
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      .${HIGHLIGHT_CLASS} {
        outline: 2px solid #f59e0b !important;
        box-shadow: 0 0 12px rgba(245, 158, 11, 0.65) !important;
        background-color: rgba(245, 158, 11, 0.14) !important;
        border-radius: 6px !important;
        transition: all 0.15s ease-in-out;
      }
    `;
    document.head.appendChild(style);
  }

  function injectToolbar() {
    const deckId = getDeckIdFromUrl();
    const existing = document.getElementById(TOOLBAR_ID);

    if (!deckId) {
      if (existing) existing.remove();
      return;
    }
    if (existing) return;

    const bar = document.createElement("div");
    bar.id = TOOLBAR_ID;
    Object.assign(bar.style, {
      position: "fixed",
      bottom: "20px",
      right: "20px",
      zIndex: "99999",
      display: "flex",
      alignItems: "center",
      gap: "8px",
      padding: "8px 12px",
      backgroundColor: "#1f1b29",
      color: "#ffffff",
      border: "1px solid #6b46c1",
      borderRadius: "8px",
      boxShadow: "0 6px 20px rgba(0, 0, 0, 0.45)",
      fontFamily: "system-ui, -apple-system, sans-serif",
      fontSize: "13px"
    });

    const statusSpan = document.createElement("span");
    statusSpan.id = "msf-status-text";
    statusSpan.style.display = "none";
    statusSpan.style.color = "#fbd38d";
    statusSpan.style.fontWeight = "600";

    const filterBtn = document.createElement("button");
    filterBtn.id = "msf-filter-btn";
    filterBtn.type = "button";
    filterBtn.textContent = "Scryfall Highlight";
    Object.assign(filterBtn.style, {
      padding: "6px 12px",
      cursor: "pointer",
      borderRadius: "5px",
      border: "none",
      backgroundColor: "#6b46c1",
      color: "#ffffff",
      fontWeight: "600",
      fontSize: "13px"
    });
    filterBtn.addEventListener("click", handleSearchClick);

    const clearBtn = document.createElement("button");
    clearBtn.id = "msf-clear-btn";
    clearBtn.type = "button";
    clearBtn.textContent = "Clear";
    Object.assign(clearBtn.style, {
      display: "none",
      padding: "6px 10px",
      cursor: "pointer",
      borderRadius: "5px",
      border: "1px solid rgba(255, 255, 255, 0.25)",
      backgroundColor: "transparent",
      color: "#e2e8f0",
      fontSize: "12px"
    });
    clearBtn.addEventListener("click", clearHighlights);

    bar.appendChild(statusSpan);
    bar.appendChild(filterBtn);
    bar.appendChild(clearBtn);
    document.body.appendChild(bar);
  }

  function updateToolbarStatus() {
    const statusSpan = document.getElementById("msf-status-text");
    const clearBtn = document.getElementById("msf-clear-btn");
    if (!statusSpan || !clearBtn) return;

    if (activeQuery) {
      statusSpan.style.display = "inline";
      statusSpan.textContent = `${activeMatchedSet.size} matched (${activeQuery})`;
      clearBtn.style.display = "inline-block";
    } else {
      statusSpan.style.display = "none";
      clearBtn.style.display = "none";
    }
  }

  function clearHighlights() {
    activeMatchedSet.clear();
    activeQuery = "";
    document.querySelectorAll(`.${HIGHLIGHT_CLASS}`).forEach((el) => {
      el.classList.remove(HIGHLIGHT_CLASS);
    });
    updateToolbarStatus();
  }

  function checkRouteChange() {
    const newDeckId = getDeckIdFromUrl();
    if (newDeckId !== currentDeckId) {
      currentDeckId = newDeckId;
      clearHighlights();
    }
    injectToolbar();
  }

  function applyHighlightsToDom() {
    document.querySelectorAll(`.${HIGHLIGHT_CLASS}`).forEach((el) => {
      el.classList.remove(HIGHLIGHT_CLASS);
    });

    if (activeMatchedSet.size === 0) return;

    // 1. Match text links / table rows in List and Stacks views
    const cardLinks = document.querySelectorAll('a[href*="/cards/"]');
    for (const link of cardLinks) {
      const rawText = (link.textContent || "").trim();
      if (!rawText) continue;

      const norm = normalizeCardName(rawText);
      if (activeMatchedSet.has(norm)) {
        const container =
          link.closest("tr") ||
          link.closest("[class*='decklist-card']") ||
          link.closest("[class*='card-item']") ||
          link.parentElement ||
          link;
        container.classList.add(HIGHLIGHT_CLASS);
      }
    }

    // 2. Match card images in Visual Grid / Spoiler / Stacks views
    const cardImages = document.querySelectorAll("img[alt]");
    for (const img of cardImages) {
      const altText = (img.getAttribute("alt") || "").trim();
      if (!altText) continue;

      const norm = normalizeCardName(altText);
      if (activeMatchedSet.has(norm)) {
        const container =
          img.closest("[class*='card-grid']") ||
          img.closest("a") ||
          img.parentElement ||
          img;
        container.classList.add(HIGHLIGHT_CLASS);
      }
    }
  }

  async function handleSearchClick() {
    const deckId = getDeckIdFromUrl();
    if (!deckId) {
      alert("Open a Moxfield deck page first.");
      return;
    }

    const queryInput = prompt(
      "Enter a Scryfall search query to highlight matching cards in this deck:\n(e.g., o-tag:card-advantage, cmc<=2, t:artifact)",
      activeQuery
    );
    if (!queryInput || !queryInput.trim()) return;

    const query = queryInput.trim();
    const btn = document.getElementById("msf-filter-btn");
    const originalText = btn.textContent;
    btn.textContent = "Searching...";
    btn.disabled = true;

    try {
      const response = await chrome.runtime.sendMessage({
        type: "HIGHLIGHT_SCRYFALL_QUERY",
        deckId,
        query
      });

      // Ignore the result if the user navigated to a different deck while fetching
      if (getDeckIdFromUrl() !== deckId) return;

      if (!response || !response.success) {
        throw new Error(response?.error || "Failed to run Scryfall search.");
      }

      currentDeckId = deckId;
      activeQuery = query;
      activeMatchedSet = new Set(response.matchedNormalized);
      updateToolbarStatus();
      applyHighlightsToDom();

      if (activeMatchedSet.size === 0) {
        alert(`0 cards in this deck matched "${query}".`);
      }
    } catch (err) {
      alert(`Error: ${err.message}`);
    } finally {
      if (document.getElementById("msf-filter-btn")) {
        btn.textContent = originalText;
        btn.disabled = false;
      }
    }
  }

  // Initialize
  currentDeckId = getDeckIdFromUrl();
  injectStyles();
  injectToolbar();

  // Catch browser Back/Forward navigation
  window.addEventListener("popstate", checkRouteChange);

  // Catch SPA link clicks and DOM updates
  let scheduled = false;
  const observer = new MutationObserver(() => {
    checkRouteChange();
    if (activeMatchedSet.size > 0 && !scheduled) {
      scheduled = true;
      requestAnimationFrame(() => {
        applyHighlightsToDom();
        scheduled = false;
      });
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
})();