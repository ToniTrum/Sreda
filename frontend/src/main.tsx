import { createRoot } from "react-dom/client";
import { AppRouter } from "./app/router";
import "./app/style.css";

createRoot(document.getElementById("root")!).render(<AppRouter />);
