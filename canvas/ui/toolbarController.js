// This module collects toolbar elements and updates the visible UI state.

// Create a toolbar controller so other modules do not need to query the DOM directly.
export const createToolbarController = (root = document) => {
  // Cache the toolbar elements we need to interact with.
  const elements = {
    penButton: root.querySelector('button[aria-label="Pen tool"]'),
    eraserButton: root.querySelector('button[aria-label="Eraser tool"]'),
    undoButton: root.querySelector('button[aria-label="Undo last action"]'),
    redoButton: root.querySelector('button[aria-label="Redo last action"]'),
    saveButton: root.querySelector('button[aria-label="Save drawing"]'),
    brushSizeSlider: root.getElementById("brushSizeSlider"),
    brushSizeValue: root.getElementById("brushSizeValue"),
    colorPicker: root.getElementById("colorPicker"),
    colorValue: root.getElementById("colorValue"),
    colorPreview: root.getElementById("colorPreview"),
  };

  // Highlight the active tool button so the user can see the current mode.
  const setActiveToolButton = (toolName) => {
    // Mark the Pen button as active only when the pen tool is selected.
    if (elements.penButton) {
      elements.penButton.classList.toggle("toolbar__button--active", toolName === "pen");
      elements.penButton.setAttribute("aria-pressed", String(toolName === "pen"));
    }

    // Mark the Eraser button as active only when the eraser tool is selected.
    if (elements.eraserButton) {
      elements.eraserButton.classList.toggle("toolbar__button--active", toolName === "eraser");
      elements.eraserButton.setAttribute("aria-pressed", String(toolName === "eraser"));
    }
  };

  // Update the brush size label beside the slider.
  const updateBrushSizeLabel = (brushSize) => {
    // Stop if the label is not present.
    if (!elements.brushSizeValue) {
      return;
    }

    // Show the current size beside the slider.
    elements.brushSizeValue.textContent = `${brushSize}px`;
  };

  // Update the color label and preview chip.
  const updateColorDisplay = (color) => {
    // Update the text label if it exists.
    if (elements.colorValue) {
      elements.colorValue.textContent = color;
    }

    // Update the color preview swatch if it exists.
    if (elements.colorPreview) {
      elements.colorPreview.style.background = color;
    }
  };

  // Enable or disable Undo and Redo depending on history availability.
  const updateHistoryButtons = ({ canUndo, canRedo }) => {
    // Undo is disabled when there is no previous state.
    if (elements.undoButton) {
      elements.undoButton.disabled = !canUndo;
    }

    // Redo is disabled when there is no next state.
    if (elements.redoButton) {
      elements.redoButton.disabled = !canRedo;
    }
  };

  // Return the public toolbar API for the rest of the app.
  return {
    elements,
    setActiveToolButton,
    updateBrushSizeLabel,
    updateColorDisplay,
    updateHistoryButtons,
  };
};
