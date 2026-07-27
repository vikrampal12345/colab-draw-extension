// This module owns the current drawing tool state and applies it to the canvas context.

// Create a tool controller so Pen and Eraser settings stay in one place.
export const createToolController = ({ context, ui }) => {
  // Keep track of the active tool so we can switch between pen and eraser.
  let activeTool = "pen";

  // Keep track of the current brush size in pixels.
  let brushSize = 2;

  // Keep track of the currently selected pen color.
  let selectedColor = "#000000";

  // Read the stroke width for a pointer event.
  const getStrokeWidth = (event) => {
    // Use the selected brush size as the base width.
    const baseWidth = brushSize;

    // Pen input should feel pressure sensitive.
    if (event.pointerType === "pen") {
      // Scale the brush size by pressure, but never go below 10%.
      return baseWidth * Math.max(event.pressure || 0, 0.1);
    }

    // Mouse input uses the selected brush size without pressure scaling.
    return baseWidth;
  };

  // Apply the active tool using a pointer event, including pressure when needed.
  const applyPointerStrokeStyle = (event) => {
    // Keep the stroke edges smooth for both tools.
    context.lineCap = "round";
    context.lineJoin = "round";

    // Apply the pointer-aware stroke width.
    context.lineWidth = getStrokeWidth(event);

    // Keep eraser compositing separate from pen color.
    if (activeTool === "eraser") {
      // Erase pixels instead of painting over them.
      context.globalCompositeOperation = "destination-out";
      context.strokeStyle = "rgba(0, 0, 0, 1)";
      return;
    }

    // Draw normally for the Pen tool.
    context.globalCompositeOperation = "source-over";
    context.strokeStyle = selectedColor;
  };

  // Apply the active tool without any pointer pressure scaling.
  const applyCurrentToolStyle = () => {
    // Keep the stroke edges smooth for both tools.
    context.lineCap = "round";
    context.lineJoin = "round";

    // Apply the current brush size as-is.
    context.lineWidth = brushSize;

    // Keep eraser compositing separate from pen color.
    if (activeTool === "eraser") {
      // Erase pixels instead of painting over them.
      context.globalCompositeOperation = "destination-out";
      context.strokeStyle = "rgba(0, 0, 0, 1)";
      return;
    }

    // Draw normally for the Pen tool.
    context.globalCompositeOperation = "source-over";
    context.strokeStyle = selectedColor;
  };

  // Switch the active tool and update the toolbar state.
  const setActiveTool = (toolName) => {
    // Remember which tool is active.
    activeTool = toolName;

    // Apply the drawing settings for the selected tool.
    applyCurrentToolStyle();

    // Update the toolbar highlight so the user sees the active tool.
    ui.setActiveToolButton(toolName);
  };

  // Change the brush size and refresh the toolbar and canvas style.
  const setBrushSize = (size) => {
    // Store the new brush size.
    brushSize = size;

    // Keep the label in sync with the slider.
    ui.updateBrushSizeLabel(brushSize);

    // Re-apply the active tool so the new width is used immediately.
    applyCurrentToolStyle();
  };

  // Change the pen color and refresh the toolbar and canvas style.
  const setSelectedColor = (color) => {
    // Store the new color in memory.
    selectedColor = color;

    // Keep the label and preview in sync with the picker.
    ui.updateColorDisplay(selectedColor);

    // Re-apply the active tool so the new color is used immediately in Pen mode.
    applyCurrentToolStyle();
  };

  // Return the public tool API used by the controller and drawing engine.
  return {
    setActiveTool,
    setBrushSize,
    setSelectedColor,
    applyPointerStrokeStyle,
    applyCurrentToolStyle,
    getActiveTool: () => activeTool,
    getBrushSize: () => brushSize,
    getSelectedColor: () => selectedColor,
  };
};
