import "../styles.css";
import { createRoot } from "react-dom/client";
import { loadModule } from "../shared/core.js";
import { App } from "./App.jsx";

// The store is plain JS served next to the page; the site actions import the same file.
const { App: Store } = await loadModule("./js/store.js");
// A link such as workbench.html?proposal=p5 opens with that proposal on the table.
const wanted = new URLSearchParams(location.search).get("proposal");
if (wanted) Store.page.select(wanted);
createRoot(document.getElementById("root")).render(<App store={Store.page} />);
