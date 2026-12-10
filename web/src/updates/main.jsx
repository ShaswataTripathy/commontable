import "../styles.css";
import { createRoot } from "react-dom/client";
import { App } from "./App.jsx";

// The full case file (with every condition) is needed to check a draft against it.
const kase = await fetch("./case-file.json").then((r) => r.json());
createRoot(document.getElementById("root")).render(<App kase={kase} />);
