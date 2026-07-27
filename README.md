# My First Chrome Extension

This is a clean, beginner-friendly Chrome Extension built with Manifest V3.

## What each file does

- `manifest.json`: The extension's configuration file. Chrome reads this first to understand the extension name, version, popup, and background service worker.
- `background.js`: A service worker that runs in the background and handles extension-wide events like installation.
- `content.js`: A placeholder content script for future page interaction. It is included for learning, but it is not connected to the manifest yet.
- `popup.html`: The HTML structure for the popup that opens when you click the extension icon.
- `popup.css`: The popup styling, including layout, colors, and button states.
- `popup.js`: The popup logic that listens for the button click and shows the greeting message.
- `icons/`: A folder reserved for extension icons. You can add icon files here later.

## Current behavior

The popup contains a single button labeled:

```text
Hello Extension
```

When clicked, it displays:

```text
Hello from my first Chrome Extension!
```

## How to load this extension in Google Chrome Developer Mode

1. Open Google Chrome.
2. Go to `chrome://extensions`.
3. Turn on **Developer mode** in the top-right corner.
4. Click **Load unpacked**.
5. Select the folder:
   - `d:\colab-draw-extension`
6. Chrome will load the extension, and you should see it in the extensions list.
7. Click the extension icon in the toolbar to open the popup.
8. Click **Hello Extension** to see the message appear.

## Notes for learning

- The popup logic lives in `popup.js` so the behavior stays separate from the HTML.
- The background service worker is intentionally minimal because the extension does not need extra background behavior yet.
- `content.js` is included so you can expand into page scripting later without restructuring the project.
