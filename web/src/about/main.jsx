import "../styles.css";
import { createRoot } from "react-dom/client";
import { loadModule } from "../shared/core.js";
import { App } from "./App.jsx";

const { CASE } = await loadModule("./js/case-data.js");
createRoot(document.getElementById("root")).render(<App c={CASE} />);
