import "../styles.css";
import { createRoot } from "react-dom/client";
import { loadModule } from "../shared/core.js";
import { App } from "./App.jsx";

// The assistant's site actions use the same store. The newest proposal with a recorded
// run starts on the table, so a visitor without a key can watch the replay.
const { App: Store } = await loadModule("./js/store.js");
const ids = Store.page.proposalIds();
Store.page.select(ids.findLast((id) => Store.page.recordedFor(id)) || ids.at(-1));
createRoot(document.getElementById("root")).render(<App store={Store.page} />);
