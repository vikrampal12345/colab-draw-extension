// This is the main controller for the drawing app.
// It wires the UI, tool state, drawing engine, history, and canvas utilities together.

import { createHistoryController } from "./history/historyController.js";
import { createDrawingController } from "./tools/drawingController.js";
import { createSaveController } from "./tools/saveController.js";
import { createToolController } from "./tools/toolController.js";
import { createToolbarController } from "./ui/toolbarController.js";
import { resizeCanvasPreserveDrawing } from "./utils/canvasUtils.js";

// Get the canvas element from the page.
const canvas = document.getElementById("drawCanvas");

// Stop early if the canvas is missing.
if (!canvas) {
  throw new Error("drawCanvas was not found.");
}

// Ask the browser for a 2D drawing context.
const context = canvas.getContext("2d");

// Stop early if the browser cannot create a 2D context.
if (!context) {
  throw new Error("2D canvas context is not available.");
}

// Create the toolbar controller so the rest of the app can update the UI cleanly.
const ui = createToolbarController(document);

// Create the tool controller so Pen, Eraser, brush size, and color stay centralized.
const toolController = createToolController({ context, ui });

// Create the history controller so undo and redo stay separate from drawing input.
const historyController = createHistoryController({
  canvas,
  context,
  ui,
  toolController,
});

// Create the drawing controller so pointer handling stays isolated.
const drawingController = createDrawingController({
  canvas,
  context,
  toolController,
  historyController,
});

// Create the save controller so PNG export stays isolated from the rest of the app.
const saveController = createSaveController({
  canvas,
  saveButton: ui.elements.saveButton,
});

// Set up the canvas and toolbar once before the user starts drawing.
const initializeCanvas = () => {
  // Set the default tool to Pen when the page loads.
  toolController.setActiveTool("pen");

  // Sync the slider value and label when the page loads.
  if (ui.elements.brushSizeSlider) {
    toolController.setBrushSize(Number(ui.elements.brushSizeSlider.value) || 2);
  } else {
    ui.updateBrushSizeLabel(toolController.getBrushSize());
  }

  // Sync the color value and preview when the page loads.
  if (ui.elements.colorPicker) {
    toolController.setSelectedColor(ui.elements.colorPicker.value || "#000000");
  } else {
    ui.updateColorDisplay(toolController.getSelectedColor());
  }

  // Resize the canvas for the current window and screen.
  resizeCanvasPreserveDrawing({
    canvas,
    context,
    applyToolStyle: () => toolController.applyCurrentToolStyle(),
  });

  // Store the initial blank canvas state for Undo.
  historyController.initializeHistory();

  // Attach the pointer down handler to start a stroke.
  canvas.addEventListener("pointerdown", drawingController.handlePointerDown);

  // Attach the pointer move handler to continue a stroke.
  canvas.addEventListener("pointermove", drawingController.handlePointerMove);

  // Attach the pointer up handler to end a stroke.
  window.addEventListener("pointerup", drawingController.handlePointerUp);

  // Also stop drawing if the pointer leaves the canvas while pressed.
  canvas.addEventListener("pointerleave", drawingController.handlePointerLeave);

  // Stop drawing if the browser cancels the pointer interaction.
  canvas.addEventListener("pointercancel", drawingController.handlePointerCancel);

  // Keep the canvas sized correctly when the window changes.
  window.addEventListener("resize", () => {
    // Resize the visible canvas without losing the current drawing.
    resizeCanvasPreserveDrawing({
      canvas,
      context,
      applyToolStyle: () => toolController.applyCurrentToolStyle(),
    });

    // Keep undo and redo in sync with the resized canvas.
    historyController.syncAfterResize();
  });

  // Switch to the Pen tool when the Pen button is clicked.
  if (ui.elements.penButton) {
    ui.elements.penButton.addEventListener("click", () => {
      toolController.setActiveTool("pen");
    });
  }

  // Switch to the Eraser tool when the Eraser button is clicked.
  if (ui.elements.eraserButton) {
    ui.elements.eraserButton.addEventListener("click", () => {
      toolController.setActiveTool("eraser");
    });
  }

  // Undo the previous state when the Undo button is clicked.
  if (ui.elements.undoButton) {
    ui.elements.undoButton.addEventListener("click", () => {
      historyController.undo().catch((error) => {
        // Log errors so history problems are easier to debug.
        console.error("Failed to undo canvas state:", error);
      });
    });
  }

  // Redo the next state when the Redo button is clicked.
  if (ui.elements.redoButton) {
    ui.elements.redoButton.addEventListener("click", () => {
      historyController.redo().catch((error) => {
        // Log errors so history problems are easier to debug.
        console.error("Failed to redo canvas state:", error);
      });
    });
  }

  // Set up the Save button so it exports locally and notifies content.js.
  saveController.initialize();

  // Update the brush size live while the slider is being dragged.
  if (ui.elements.brushSizeSlider) {
    ui.elements.brushSizeSlider.addEventListener("input", () => {
      // Read the latest slider value as a number.
      const nextSize = Number(ui.elements.brushSizeSlider.value) || 2;

      // Apply the new size immediately.
      toolController.setBrushSize(nextSize);
    });
  }

  // Update the drawing color live while the color picker changes.
  if (ui.elements.colorPicker) {
    ui.elements.colorPicker.addEventListener("input", () => {
      // Read the latest color from the picker.
      const nextColor = ui.elements.colorPicker.value || "#000000";

      // Apply the new color immediately.
      toolController.setSelectedColor(nextColor);
    });
  }

  // Wire the Close button so the parent page can remove the inline Draw Cell.
  const closeButton = document.querySelector('button[aria-label="Close drawing window"]');

  // Stop if the Close button cannot be found.
  if (closeButton) {
    closeButton.addEventListener("click", () => {
      // Tell content.js to remove the Draw Cell from the notebook.
      window.parent.postMessage({ type: "colab-draw-close" }, "*");
    });
  }
};

// Prepare the drawing app when the page loads.
initializeCanvas();
