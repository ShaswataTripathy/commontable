import "../styles.css";
import { createRoot } from "react-dom/client";
import { loadModule } from "../shared/core.js";
import { App } from "./App.jsx";

// The same page serves CommonTable and every desk; a desk has its own data module.
let desk = null;
let tableBase = "./";
try {
  const { DeskCore } = await loadModule("./js/desk-core.js");
  desk = { party: DeskCore.DATA.party_key, short: DeskCore.DATA.short };
  tableBase = DeskCore.DATA.table_url;
} catch {
  // Not a desk: this is CommonTable.
}
createRoot(document.getElementById("root")).render(<App desk={desk} tableBase={tableBase} />);
