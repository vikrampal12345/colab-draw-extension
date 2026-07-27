// This module owns undo and redo history for the canvas drawing engine.

import { captureCanvasSnapshot, getDevicePixelRatio, getDisplaySize } from "../utils/canvasUtils.js";

// Create a history controller so undo and redo stay isolated from drawing input.
export const createHistoryController = ({ canvas, context, ui, toolController }) => {
  // Keep the undo history as canvas snapshots in the order they were created.
  let undoStack = [];

  // Keep the redo history as canvas snapshots that can be brought back.
  let redoStack = [];

  // Keep a version number so we can ignore older restore operations.
  let restoreOperationId = 0;

  // Update the Undo and Redo buttons based on the current history stacks.
  const updateHistoryButtons = () => {
    // Undo is available only when there is an older state to return to.
    ui.updateHistoryButtons({ canUndo: undoStack.length > 1, canRedo: redoStack.length > 0 });
  };

  // Restore a canvas snapshot onto the current canvas.
  const restoreCanvasState = (state) => {
    // Create a new image so we can draw the saved snapshot back onto the canvas.
    const image = new Image();

    // Remember which restore request is the newest one.
    const currentRestoreId = ++restoreOperationId;

    // Return a promise so Undo and Redo can wait for the image to load.
    return new Promise((resolve, reject) => {
      // Draw the snapshot only after the image has loaded.
      image.onload = () => {
        // Ignore older restore requests if a newer one started first.
        if (currentRestoreId !== restoreOperationId) {
          resolve();
          return;
        }

        // Read the current canvas size in CSS pixels.
        const { width, height } = getDisplaySize(canvas);

        // Read the current device pixel ratio.
        const dpr = getDevicePixelRatio();

        // Reset the transform so drawing happens in CSS pixel coordinates.
        context.setTransform(dpr, 0, 0, dpr, 0, 0);

        // Restore the image using normal painting, not erasing.
        context.globalCompositeOperation = "source-over";

        // Clear the canvas before drawing the saved snapshot.
        context.clearRect(0, 0, width, height);

        // Draw the saved snapshot to fit the current canvas size.
        context.drawImage(image, 0, 0, image.width, image.height, 0, 0, width, height);

        // Put the active tool settings back after restoring the image.
        toolController.applyCurrentToolStyle();

        // Finish the restore request.
        resolve();
      };

      // Report an error if the saved snapshot cannot load.
      image.onerror = () => reject(new Error("Failed to restore a canvas state."));

      // Start loading the snapshot image.
      image.src = state;
    });
  };

  // Initialize the history with the current blank canvas.
  const initializeHistory = () => {
    // Store the starting blank state so Undo can return to it.
    undoStack = [captureCanvasSnapshot(canvas)];

    // A fresh canvas has no redo history.
    redoStack = [];

    // Update the button states for the starting history.
    updateHistoryButtons();
  };

  // Save the current canvas into the undo stack and clear any redo states.
  const saveCanvasState = () => {
    // Store the newest snapshot as the current version of the canvas.
    undoStack.push(captureCanvasSnapshot(canvas));

    // A new drawing means redo history is no longer valid.
    redoStack = [];

    // Refresh the button states after changing the history.
    updateHistoryButtons();
  };

  // Keep the current undo history aligned with a resize operation.
  const syncAfterResize = () => {
    // Keep the current snapshot at the top of the undo stack.
    if (undoStack.length > 0) {
      undoStack[undoStack.length - 1] = captureCanvasSnapshot(canvas);
    }

    // A resize invalidates redo history because the canvas has changed.
    redoStack = [];

    // Refresh the button states after changing the history.
    updateHistoryButtons();
  };

  // Undo the last completed drawing stroke.
  const undo = async () => {
    // Stop if there is no earlier state to return to.
    if (undoStack.length <= 1) {
      updateHistoryButtons();
      return;
    }

    // Move the current canvas snapshot into the redo history.
    const currentState = undoStack.pop();
    redoStack.push(currentState);

    // Restore the new top state from the undo stack.
    await restoreCanvasState(undoStack[undoStack.length - 1]);

    // Refresh the buttons after the history changes.
    updateHistoryButtons();
  };

  // Redo the last undone drawing stroke.
  const redo = async () => {
    // Stop if there is no future state to restore.
    if (redoStack.length === 0) {
      updateHistoryButtons();
      return;
    }

    // Pull the next snapshot out of the redo history.
    const nextState = redoStack.pop();

    // Put it back into the undo history because it is now current again.
    undoStack.push(nextState);

    // Restore the redone state onto the canvas.
    await restoreCanvasState(nextState);

    // Refresh the buttons after the history changes.
    updateHistoryButtons();
  };

  // Return the public history API used by the main controller.
  return {
    initializeHistory,
    saveCanvasState,
    syncAfterResize,
    undo,
    redo,
    updateHistoryButtons,
  };
};
