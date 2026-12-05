import { jsx as _jsx } from "react/jsx-runtime";
import { ic } from "../art";
export function Icon({ name }) {
    return _jsx("span", { className: "ui-icon", "aria-hidden": "true", dangerouslySetInnerHTML: { __html: ic(name) } });
}
