// This file runs in the background as a service worker.
// It is a good place for extension-wide events that should work even when the popup is closed.

chrome.runtime.onInstalled.addListener(() => {
  console.log("My First Chrome Extension was installed.");
});
