import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
export function Heading({ title, subtitle }) { return _jsxs("div", { className: "heading", children: [_jsx("h1", { children: title }), subtitle && _jsx("p", { className: "sub", children: subtitle })] }); }
export function Card({ title, children, className = '' }) { return _jsxs("section", { className: 'box ' + className, children: [title && _jsx("h2", { children: title }), children] }); }
export function Empty({ children }) { return _jsx("div", { className: "hint", children: children }); }
export { Icon } from "./Icon";
export { BrandMark } from "./BrandMark";
export { Feedback } from "./Feedback";
