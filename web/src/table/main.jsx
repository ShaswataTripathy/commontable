import "../styles.css";
import { createRoot } from "react-dom/client";
import { loadModule } from "../shared/core.js";
import { App } from "./App.jsx";

// The store is plain JS served next to the page; the site actions import the same file.
const { App: Store } = await loadModule("./js/store.js");
createRoot(document.getElementById("root")).render(<App store={Store.page} />);
