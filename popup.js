// This script handles the popup button click.
// It uses modern JavaScript features like const, arrow functions, and template-free DOM updates.

document.addEventListener("DOMContentLoaded", () => {
  const helloButton = document.querySelector("#helloButton");

  if (!helloButton) {
    console.warn("Popup elements were not found.");
    return;
  }

  helloButton.addEventListener("click", () => {
    helloButton.textContent = "Hello from my first Chrome Extension!";
    helloButton.disabled = true;
  });
});
