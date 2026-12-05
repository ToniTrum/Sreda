import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { readFile } from "./api/materials";
export function Attachment({ file, id, preview, }) {
    const [url, set] = useState();
    const [error, fail] = useState(false);
    useEffect(() => {
        let active = true, src = "";
        fail(false);
        set(undefined);
        Promise.resolve(preview ?? readFile(file.storageId ?? id))
            .then((blob) => {
            if (active) {
                src = URL.createObjectURL(blob);
                set(src);
            }
        })
            .catch(() => {
            if (active)
                fail(true);
        });
        return () => {
            active = false;
            URL.revokeObjectURL(src);
        };
    }, [id, preview, file.storageId]);
    const style = { maxWidth: "100%", maxHeight: 300, display: "block" };
    return (_jsxs("div", { children: [file.name, error ? (_jsx("p", { children: "\u0424\u0430\u0439\u043B \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D." })) : (url &&
                (file.type.startsWith("video") ? (_jsx("video", { controls: true, playsInline: true, preload: "metadata", style: style, src: url, onError: () => fail(true) })) : file.type.startsWith("image") ? (_jsx("img", { style: style, src: url, alt: file.name, onError: () => fail(true) })) : (_jsx("a", { className: "textlink", href: url, download: file.name, children: "\u0421\u043A\u0430\u0447\u0430\u0442\u044C TXT" }))))] }));
}
