// This module contains low-level canvas helpers that other modules can reuse.

// Read the current device pixel ratio so the canvas stays sharp.
export const getDevicePixelRatio = () => window.devicePixelRatio || 1;

// Read the visible canvas size in CSS pixels.
export const getDisplaySize = (canvas) => {
  // Measure the canvas on the page.
  const rect = canvas.getBoundingClientRect();

  // Return the visible width and height.
  return {
    width: Math.max(1, Math.round(rect.width)),
    height: Math.max(1, Math.round(rect.height)),
  };
};

// Convert a pointer event into canvas coordinates.
export const getPointFromPointerEvent = (event, canvas) => {
  // Read the visible canvas position.
  const rect = canvas.getBoundingClientRect();

  // Convert the pointer position to canvas-local coordinates.
  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top,
  };
};

// Capture the current canvas as a PNG data URL snapshot.
export const captureCanvasSnapshot = (canvas) => canvas.toDataURL("image/png");

// Resize the canvas while keeping the current drawing visible.
export const resizeCanvasPreserveDrawing = ({ canvas, context, applyToolStyle }) => {
  // Read the visible size before changing the internal bitmap size.
  const { width, height } = getDisplaySize(canvas);

  // Read the device pixel ratio so the canvas looks sharp on high-DPI screens.
  const dpr = getDevicePixelRatio();

  // Save the current drawing so resizing does not erase it.
  const snapshot = document.createElement("canvas");

  // Copy the old bitmap size into the snapshot.
  snapshot.width = canvas.width;
  snapshot.height = canvas.height;

  // Copy the current drawing into the snapshot if something exists.
  if (snapshot.width > 0 && snapshot.height > 0) {
    const snapshotContext = snapshot.getContext("2d");

    // Stop if the snapshot context cannot be created.
    if (snapshotContext) {
      snapshotContext.drawImage(canvas, 0, 0);
    }
  }

  // Match the canvas bitmap to the visible size times the device pixel ratio.
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);

  // Reset the drawing transform so we can draw using CSS pixel coordinates.
  context.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Draw the snapshot with normal painting so resize works even if eraser mode is active.
  context.globalCompositeOperation = "source-over";

  // Clear the visible canvas area before restoring the previous image.
  context.clearRect(0, 0, width, height);

  // Restore the previous drawing scaled to the new size.
  if (snapshot.width > 0 && snapshot.height > 0) {
    context.drawImage(snapshot, 0, 0, snapshot.width, snapshot.height, 0, 0, width, height);
  }

  // Re-apply the current drawing style after resizing.
  applyToolStyle();
};
