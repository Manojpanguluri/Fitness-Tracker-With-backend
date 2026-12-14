# Simple React files

This is the React version of the fitness tracker.

- `App.jsx` contains the page and the form logic.
- `main.jsx` displays `App` inside the root element.
- `style.css` contains the styling.

It uses only two React ideas:

1. A **component** (`ProgressCard`) to avoid repeating the same card layout.
2. **useState** to remember the selected activity, minutes, and success message.

To use these files in a React project, place them in the project's `src` folder. Your `index.html` needs a `<div id="root"></div>` element.
