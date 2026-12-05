import { jsx as _jsx } from "react/jsx-runtime";
export function Feedback({ tone, children }) {
    return _jsx("p", { className: "feedback", "data-tone": tone, role: tone === "error" ? "alert" : "status", children: children });
}
