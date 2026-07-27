// This module contains small helpers for exporting the canvas as an image.

// Format a number as two digits so timestamps stay readable.
export const padTwoDigits = (value) => String(value).padStart(2, "0");

// Build the PNG filename using the requested timestamp format.
export const buildPngFileName = () => {
  // Read the current time for the file name.
  const now = new Date();

  // Build the YYYY-MM-DD-HH-MM-SS format requested by the user.
  return [
    "drawing",
    now.getFullYear(),
    padTwoDigits(now.getMonth() + 1),
    padTwoDigits(now.getDate()),
    padTwoDigits(now.getHours()),
    padTwoDigits(now.getMinutes()),
    padTwoDigits(now.getSeconds()),
  ].join("-") + ".png";
};

// Convert a canvas into a PNG blob.
export const canvasToPngBlob = (canvas) =>
  new Promise((resolve, reject) => {
    // Stop early if the browser does not support blob export.
    if (!canvas.toBlob) {
      reject(new Error("PNG export is not supported in this browser."));
      return;
    }

    // Export the visible canvas as a PNG blob.
    canvas.toBlob((blob) => {
      // Fail gracefully when the browser cannot create the blob.
      if (!blob) {
        reject(new Error("Failed to create a PNG from the canvas."));
        return;
      }

      // Resolve with the generated PNG blob.
      resolve(blob);
    }, "image/png");
  });

// Convert a Blob into a Base64 data URL.
export const blobToDataUrl = (blob) =>
  new Promise((resolve, reject) => {
    // Create a file reader so we can turn the blob into a data URL.
    const reader = new FileReader();

    // Resolve with the Base64 data URL when reading completes.
    reader.onload = () => resolve(String(reader.result || ""));

    // Fail gracefully if the blob cannot be read.
    reader.onerror = () => reject(new Error("Failed to convert the image blob to a data URL."));

    // Start reading the blob as a Base64 data URL.
    reader.readAsDataURL(blob);
  });