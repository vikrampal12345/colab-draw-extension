// This module owns the Save button behavior and keeps the export local.

import { buildPngFileName, canvasToPngBlob } from "../utils/imageExport.js";

// Create a save controller so the PNG export logic stays isolated from drawing input.
export const createSaveController = ({ canvas, saveButton }) => {
  // Download a PNG blob without clearing the canvas.
  const downloadCanvasAsPng = async () => {
    // Export the current canvas to a PNG blob.
    const pngBlob = await canvasToPngBlob(canvas);

    // Create a temporary object URL for the generated PNG.
    const objectUrl = URL.createObjectURL(pngBlob);

    // Create a temporary link so the browser downloads the file.
    const downloadLink = document.createElement("a");

    // Point the link at the generated PNG blob.
    downloadLink.href = objectUrl;

    // Use the requested timestamped filename.
    downloadLink.download = buildPngFileName();

    // Add the link to the page so the browser can click it.
    document.body.appendChild(downloadLink);

    // Trigger the download.
    downloadLink.click();

    // Remove the temporary link right away.
    downloadLink.remove();

    // Release the object URL after the browser has started the download.
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
  };

  // Attach the Save click handler if the button exists.
  const initialize = () => {
    // Stop if there is no Save button on the toolbar.
    if (!saveButton) {
      return;
    }

    // When Save is clicked, export the canvas locally as a PNG file.
    saveButton.addEventListener("click", () => {
      downloadCanvasAsPng().catch((error) => {
        // Log the error so the failure is visible to the developer.
        console.error("Failed to export the drawing as PNG:", error);
      });
    });
  };

  // Return the public API used by the main controller.
  return {
    initialize,
  };
};