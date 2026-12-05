import { jsx as _jsx } from "react/jsx-runtime";
import { penguin } from "../../../shared/art";
export function Penguin({ pose = "idle" }) {
    // The prototype supplies the SVG for each pose.
    return _jsx("span", { "aria-hidden": "true", dangerouslySetInnerHTML: { __html: penguin(pose) } });
}
