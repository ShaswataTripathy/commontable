import "../styles.css";
import { createRoot } from "react-dom/client";
import { loadModule } from "../shared/core.js";
import { App } from "./App.jsx";

const { DeskCore } = await loadModule("./js/desk-core.js");
const core = { DATA: DeskCore.DATA, conditionsAsOf: (a, t) => DeskCore.conditionsAsOf(a, t) };
document.title = `${DeskCore.DATA.short} desk · CommonTable`;
createRoot(document.getElementById("root")).render(<App core={core} />);
