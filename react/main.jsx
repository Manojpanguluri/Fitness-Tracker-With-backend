import { createRoot } from "react-dom/client";
import App from "./App";

// Finds the div with id="root" in index.html and shows the App component.
createRoot(document.getElementById("root")).render(<App />);
