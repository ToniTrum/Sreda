import { jsx as _jsx } from "react/jsx-runtime";
import "./styles/system.css";
import { createRoot } from "react-dom/client";
import { AppRouter } from "./app/router";
createRoot(document.getElementById("root")).render(_jsx(AppRouter, {}));
