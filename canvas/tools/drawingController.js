// This module owns the pointer-driven drawing interaction for the canvas.

import { getPointFromPointerEvent } from "../utils/canvasUtils.js";

// Create a drawing controller so pointer events stay isolated from the main controller.
export const createDrawingController = ({ canvas, context, toolController, historyController }) => {
  // Keep track of whether a pointer is currently drawing.
  let isDrawing = false;

  // Keep the current pointer position in canvas coordinates.
  let lastPoint = { x: 0, y: 0 };

  // Keep track of the pointer that started the current stroke.
  let activePointerId = null;

  // Start a new stroke when the pointer is pressed down.
  const handlePointerDown = (event) => {
    // Ignore touch input because this drawing engine is mouse and pen only.
    if (event.pointerType !== "mouse" && event.pointerType !== "pen") {
      return;
    }

    // Ignore secondary mouse buttons.
    if (event.button !== 0) {
      return;
    }

    // Do not start another stroke while one is already active.
    if (isDrawing) {
      return;
    }

    // Remember which pointer owns this stroke.
    activePointerId = event.pointerId;

    // Mark that drawing has started.
    isDrawing = true;

    // Store the first point of the stroke.
    lastPoint = getPointFromPointerEvent(event, canvas);

    // Apply the right brush width and color for the current pointer.
    toolController.applyPointerStrokeStyle(event);

    // Begin a new drawing path.
    context.beginPath();

    // Move the pen or eraser to the starting point.
    context.moveTo(lastPoint.x, lastPoint.y);

    // Draw a tiny mark so a click without movement still leaves a dot.
    context.lineTo(lastPoint.x, lastPoint.y);

    // Paint the first point immediately.
    context.stroke();
  };

  // Continue drawing while the pointer is moving and held down.
  const handlePointerMove = (event) => {
    // Stop if drawing is not active.
    if (!isDrawing) {
      return;
    }

    // Ignore pointers that did not start the current stroke.
    if (activePointerId !== null && event.pointerId !== activePointerId) {
      return;
    }

    // Read the current pointer position.
    const currentPoint = getPointFromPointerEvent(event, canvas);

    // Re-apply the correct width and compositing mode on every segment.
    toolController.applyPointerStrokeStyle(event);

    // Draw a line from the last point to the current point.
    context.lineTo(currentPoint.x, currentPoint.y);

    // Paint the new segment.
    context.stroke();

    // Save the point for the next pointermove event.
    lastPoint = currentPoint;
  };

  // Finish the current stroke and save the canvas state.
  const finishStroke = (event) => {
    // Stop if drawing is not active.
    if (!isDrawing) {
      return;
    }

    // Ignore pointer-up or pointer-leave events from another pointer.
    if (event && activePointerId !== null && event.pointerId !== activePointerId) {
      return;
    }

    // Stop the drawing mode.
    isDrawing = false;

    // Clear the active pointer so the next stroke can begin cleanly.
    activePointerId = null;

    // Close the current path so the next stroke starts cleanly.
    context.closePath();

    // Save the canvas after the stroke is completed.
    historyController.saveCanvasState();
  };

  // Return the public pointer handlers used by the main controller.
  return {
    handlePointerDown,
    handlePointerMove,
    handlePointerUp: finishStroke,
    handlePointerLeave: finishStroke,
    handlePointerCancel: finishStroke,
  };
};
