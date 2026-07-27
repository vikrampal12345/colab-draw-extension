// import { DrawCell } from "./canvas/DrawCell.js";
// This content script runs only on Google Colab pages.
// Its job is limited to adding a Draw button and inserting a placeholder cell.

const DRAW_BUTTON_ID = "toolbar-add-draw";
const TEXT_BUTTON_ID = "toolbar-add-text";
const OBSERVER_FLAG = "__colabDrawButtonObserverStarted";

// Keep a small registry so each Draw Cell can manage its own state later.
const drawCellRegistry = new Map();

// Use a counter to give every Draw Cell a unique id.
let drawCellSequence = 0;

// Insert a node immediately after another node.
const insertAfter = (referenceNode, newNode) => {
	// Do nothing if the reference node is not attached.
	if (!referenceNode.parentNode) {
		return false;
	}

	if (referenceNode.nextSibling) {
		referenceNode.parentNode.insertBefore(newNode, referenceNode.nextSibling);
	} else {
		referenceNode.parentNode.appendChild(newNode);
	}

	return true;
};

// Check whether a node belongs to the extension rather than to native Colab.
const isDrawCellElement = (element) => {
	// Treat only elements with the explicit draw-cell marker as extension cells.
	return Boolean(element && element.getAttribute && element.getAttribute("data-draw-cell") === "true");
};

// Check whether a candidate element looks like a real Colab notebook cell.
const isNativeNotebookCell = (element) => {
	// Skip anything that belongs to the extension.
	if (isDrawCellElement(element)) {
		return false;
	}

	// Use visibility so we only target cells the user can actually select.
	const rect = element.getBoundingClientRect();
	return rect.width > 0 && rect.height > 0;
};

// Build the next unique id for a Draw Cell.
const createDrawCellId = () => {
	// Increment first so the first cell becomes draw-cell-1.
	drawCellSequence += 1;

	// Return a readable id that is unique across all inserted cells.
	return `draw-cell-${drawCellSequence}`;
};

// Create the state object that belongs to one Draw Cell.
const createDrawCellState = () => {
	// Give this cell its own unique identity.
	const cellId = createDrawCellId();

	// Store everything we may need for future features such as toolbar and canvas.
	return {
		id: cellId,
		rootElement: null,
		titleElement: null,
		bodyElement: null,
	};
};

// Register a Draw Cell state so each cell can be managed independently later.
const registerDrawCellState = (drawCellState) => {
	// Keep the state in a Map keyed by the cell id.
	drawCellRegistry.set(drawCellState.id, drawCellState);
	return drawCellState;
};

// Remove a Draw Cell state from the registry when the cell is deleted.
const unregisterDrawCellState = (drawCellId) => {
	// Forget the state so future code does not keep stale references.
	drawCellRegistry.delete(drawCellId);
};

// Find the currently focused native Colab cell so we can insert after it.
const findFocusedNotebookCell = () => {
	// Use the exact Colab focus selector requested by the user.
	const focusedCell = document.querySelector(".notebook-cell.focused");

	// Return the focused cell when it exists and is not one of our Draw Cells.
	if (focusedCell && !isDrawCellElement(focusedCell)) {
		return focusedCell;
	}

	// Fall back to the body if Colab has not exposed a focused cell yet.
	return document.body;
};

// Remove a specific Draw Cell when future Close functionality needs it.
const closeDrawCell = (drawCellId) => {
	// Look up the state for the requested cell.
	const drawCellState = drawCellRegistry.get(drawCellId);

	// Stop if that cell no longer exists.
	if (!drawCellState || !drawCellState.rootElement) {
		return;
	}

	// Remove the notebook element from the page.
	drawCellState.rootElement.remove();

	// Remove the state from the registry.
	unregisterDrawCellState(drawCellId);
};

// Build the placeholder content that will live inside one Draw Cell.
const buildDrawCellContent = (drawCellState) => {
	// Create the header text requested for the placeholder.
	const title = document.createElement("div");
	title.textContent = "🎨 Draw Cell";
	title.style.padding = "12px 16px 4px";
	title.style.fontSize = "14px";
	title.style.fontWeight = "600";
	title.style.color = "#1f1f1f";
	title.style.lineHeight = "1.4";

	// Create the body text requested for the placeholder.
	const placeholder = document.createElement("div");
	placeholder.textContent = "This is a custom drawing cell.";
	placeholder.style.padding = "0 16px 16px";
	placeholder.style.fontSize = "13px";
	placeholder.style.color = "#5f6368";
	placeholder.style.lineHeight = "1.5";

	// Save the cell parts in the state so later features can reuse them.
	drawCellState.titleElement = title;
	drawCellState.bodyElement = placeholder;

	return [title, placeholder];
};

// Create the outer notebook-style container for one Draw Cell.
const buildDrawCellContainer = (drawCellState) => {
	// Build a container that visually resembles a notebook cell.
	const cell = document.createElement("div");
	cell.id = drawCellState.id;
	cell.setAttribute("data-draw-cell", "true");
	cell.style.margin = "12px 0";
	cell.style.padding = "0";
	cell.style.border = "1px solid rgba(0, 0, 0, 0.12)";
	cell.style.borderRadius = "12px";
	cell.style.background = "#ffffff";
	cell.style.boxShadow = "0 1px 3px rgba(0, 0, 0, 0.08)";
	cell.style.overflow = "hidden";
	cell.style.width = "100%";
	cell.style.boxSizing = "border-box";

	// Save the root element in the state so we can remove it later.
	drawCellState.rootElement = cell;

	return cell;
};

// Create the inline placeholder cell that will sit inside the notebook.
const openDrawCell = () => {
	// Create a fresh state object for this click.
	const drawCellState = registerDrawCellState(createDrawCellState());

	// Build the root cell container for this specific state.
	const cell = buildDrawCellContainer(drawCellState);

	// Make sure clicks inside the placeholder never bubble back to Colab.
	cell.addEventListener("mousedown", (event) => {
		event.stopPropagation();
	});
	cell.addEventListener("pointerdown", (event) => {
		event.stopPropagation();
	});
	cell.addEventListener("click", (event) => {
		event.stopPropagation();
	});

	// Build the placeholder content and keep references in the cell state.
	const [title, placeholder] = buildDrawCellContent(drawCellState);

	// Place the requested content into the new cell.
	cell.appendChild(title);
	cell.appendChild(placeholder);

	// Insert the cell near the current notebook flow instead of attaching it to the whole page.
	const anchor = findFocusedNotebookCell();
	if (anchor && anchor !== document.body) {
		insertAfter(anchor, cell);
	} else {
		document.body.appendChild(cell);
	}
};

// Inject the Draw button after Colab's Text button.
const addDrawButton = () => {
	// Find Colab's existing Text button, which acts as our stable anchor.
	const textButton = document.getElementById(TEXT_BUTTON_ID);
	if (!textButton) {
		return;
	}

	// Prevent duplicate Draw buttons when Colab re-renders its toolbar.
	if (document.getElementById(DRAW_BUTTON_ID)) {
		return;
	}

	// Clone the Text button so the new button matches Colab's styling.
	const drawButton = textButton.cloneNode(false);
	drawButton.id = DRAW_BUTTON_ID;
	drawButton.textContent = "Draw";
	drawButton.setAttribute("aria-label", "Draw");
	drawButton.setAttribute("type", "button");

	// Open the placeholder cell when the user clicks Draw.
	drawButton.addEventListener("click", openDrawCell);
	textButton.insertAdjacentElement("afterend", drawButton);
};

// Keep the Draw button available while Colab updates the page dynamically.
const startObserver = () => {
	// Do not register the observer twice.
	if (window[OBSERVER_FLAG]) {
		return;
	}

	// Mark the observer as started for this page load.
	window[OBSERVER_FLAG] = true;

	// Try once immediately in case the toolbar is already present.
	addDrawButton();

	// Watch for Colab SPA updates that may re-render the toolbar.
	const observer = new MutationObserver(() => {
		// Re-add the button if Colab replaced the toolbar DOM.
		addDrawButton();
	});

	// Observe document changes broadly because Colab updates its layout dynamically.
	observer.observe(document.body, {
		subtree: true,
		childList: true,
	});
};

// Start the minimal integration once the document body is ready.
const start = () => {
	// Install the toolbar observer that keeps Draw available.
	startObserver();
};

// Start immediately if the body already exists, otherwise wait for DOMContentLoaded.
if (document.body) {
	start();
} else {
	document.addEventListener("DOMContentLoaded", start, { once: true });
}
