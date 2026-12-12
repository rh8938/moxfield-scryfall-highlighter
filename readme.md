# Moxfield Scryfall Highlighter

A lightweight Chrome extension that lets you run any [Scryfall](https://scryfall.com) search query directly on a [Moxfield](https://www.moxfield.com) deck page and highlights every matching card in your decklist with a glowing border.

## Features
- **Full Scryfall Syntax Support:** Filter your deck using oracle tags (`o-tag:card-advantage`, `o-tag:ramp`), mana value (`cmc<=2`), card types (`t:artifact`), oracle text (`o:"draw a card"`), and more.
- **No Query Length or Nesting Limits:** Intersects your decklist with Scryfall's API in the background, bypassing Scryfall's 1,024-character search bar cap and 20-nested-condition limit.
- **Works Across Views:** Highlights matching cards across Moxfield's **List**, **Stacks**, and **Visual** views.
- **Auto-Resets on Navigation:** Automatically clears active highlights when switching between decks or pages.

---

## Installation

### Option 1: Install from a Release `.zip`
1. Download the latest `.zip` file from the **Releases** page (or click **Code → Download ZIP** on this repository).
2. Unzip the downloaded file into a permanent folder on your computer *(do not delete this folder after installing, as Chrome loads the extension from it)*.
3. Open Chrome and go to `chrome://extensions/`.
4. Toggle **Developer mode** **ON** in the top-right corner.
5. Click **Load unpacked** in the top-left corner and select the unzipped folder containing `manifest.json`.

### Option 2: Install Manually from the 3 Source Files
1. Create a new folder on your computer named `moxfield-scryfall-highlighter`.
2. Save the three repository files inside that folder with the exact filenames below:
   ```text
   moxfield-scryfall-highlighter/
   ├── manifest.json
   ├── background.js
   └── content.js

3. Open Chrome and navigate to chrome://extensions/.
4. Enable Developer mode using the toggle in the top-right corner.
5. Click Load unpacked and select your moxfield-scryfall-highlighter folder.

## How to Use
1. Open any public or unlisted deck on moxfield.com.
2. Click the Scryfall Highlight button in the bottom-right corner of the page.
3. Enter any Scryfall search query (e.g., o-tag:removal or t:instant cmc<=2) and press Enter.
4. Matching cards in your deck will be highlighted with an amber border, and the toolbar will display the total match count. Click Clear to remove the highlights.

<img width="3116" height="1851" alt="image" src="https://github.com/user-attachments/assets/660a43ac-ca3c-44bf-bed0-2a24daab3f70" />

Code partially generated and reviewed with Gemini
