const SCRYFALL_HEADERS = {
  "Accept": "application/json;q=0.9,*/*;q=0.8",
  "User-Agent": "MoxfieldScryfallHighlighter/1.0"
};

function normalizeCardName(name) {
  return name
    .split(" // ")[0]
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’']/g, "'")
    .trim()
    .toLowerCase();
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === "HIGHLIGHT_SCRYFALL_QUERY") {
    findMatchingDeckCards(request.deckId, request.query)
      .then((result) => sendResponse({ success: true, ...result }))
      .catch((error) => sendResponse({ success: false, error: error.message }));
    return true;
  }
});

async function fetchMoxfieldDeckMap(deckId) {
  const response = await fetch(`https://api2.moxfield.com/v2/decks/all/${deckId}`, {
    headers: { "Accept": "application/json" }
  });

  if (!response.ok) {
    throw new Error(`Moxfield API error (${response.status}). Make sure the deck is public or unlisted.`);
  }

  const data = await response.json();
  const deckCards = new Map(); // normalizedName -> displayName

  const boards = ["mainboard", "sideboard", "commanders", "companions", "signatureSpells"];
  for (const board of boards) {
    if (!data[board]) continue;
    for (const rawName of Object.keys(data[board])) {
      const displayName = rawName.split(" // ")[0].trim();
      deckCards.set(normalizeCardName(displayName), displayName);
    }
  }

  return deckCards;
}

async function fetchAllScryfallCards(query) {
  const params = new URLSearchParams({
    q: query,
    unique: "cards"
  });

  let url = `https://api.scryfall.com/cards/search?${params.toString()}`;
  const allCards = [];

  while (url) {
    const response = await fetch(url, { headers: SCRYFALL_HEADERS });

    if (response.status === 404) {
      return [];
    }

    if (!response.ok) {
      const errBody = await response.json().catch(() => ({}));
      throw new Error(errBody.details || `Scryfall API error (${response.status}).`);
    }

    const page = await response.json();
    if (Array.isArray(page.data)) {
      allCards.push(...page.data);
    }

    url = page.has_more && page.next_page ? page.next_page : null;
    if (url) {
      await sleep(550);
    }
  }

  return allCards;
}

async function findMatchingDeckCards(deckId, query) {
  const [deckMap, scryfallCards] = await Promise.all([
    fetchMoxfieldDeckMap(deckId),
    fetchAllScryfallCards(query)
  ]);

  const matchedNormalized = [];
  const matchedDisplayNames = [];

  for (const card of scryfallCards) {
    const norm = normalizeCardName(card.name);
    if (deckMap.has(norm)) {
      matchedNormalized.push(norm);
      matchedDisplayNames.push(deckMap.get(norm));
      deckMap.delete(norm); // Avoid duplicate entries
    }
  }

  return {
    matchedNormalized,
    matchedDisplayNames
  };
}