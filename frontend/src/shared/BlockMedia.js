import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
export function BlockMedia({ items }) {
    const base = new URL(import.meta.env.VITE_API_BASE || "/api/v1", window.location.href);
    return _jsx(_Fragment, { children: items?.map((item, index) => {
            const src = new URL(item.url, base).href;
            const style = { maxWidth: "100%", maxHeight: "70vh" };
            return _jsxs("figure", { children: [item.type === "video"
                        ? _jsx("video", { src: src, controls: true, playsInline: true, preload: "metadata", "aria-label": item.title, style: style })
                        : _jsx("img", { src: src, alt: item.title, loading: "lazy", style: style }), item.caption && _jsx("figcaption", { children: item.caption })] }, index);
        }) });
}
