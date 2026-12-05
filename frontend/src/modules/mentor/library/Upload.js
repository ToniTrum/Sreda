import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from "react";
import { accept, inspect, createMaterial } from "../../../shared/api/materials";
import { Attachment } from "../../../shared/Attachment";
export function Upload({ saved }) {
    const [item, set] = useState();
    const [busy, wait] = useState(false);
    const [error, fail] = useState("");
    const [title, name] = useState("");
    const [source, text] = useState("");
    const run = async (fn) => {
        wait(true);
        fail("");
        try {
            await fn();
        }
        catch (e) {
            fail(e instanceof Error ? e.message : "Ошибка обработки");
        }
        finally {
            wait(false);
        }
    };
    return (_jsxs("form", { className: "box", onSubmit: (e) => {
            e.preventDefault();
            void run(async () => {
                saved(await createMaterial(title, [item?.text, source].filter(Boolean).join("\n\n"), item?.file));
                set(undefined);
                name("");
                text("");
            });
        }, children: [_jsx("h2", { children: "\u041D\u043E\u0432\u044B\u0439 \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B" }), _jsxs("fieldset", { disabled: busy, style: { border: 0, minWidth: 0, padding: 0 }, children: [_jsxs("label", { children: ["\u041F\u0440\u0438\u043A\u0440\u0435\u043F\u0438\u0442\u044C \u0432\u0438\u0434\u0435\u043E, \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u0435 \u0438\u043B\u0438 TXT", _jsx("input", { type: "file", accept: accept, onChange: (e) => {
                                    const f = e.target.files?.[0];
                                    e.target.value = "";
                                    if (f)
                                        void run(async () => {
                                            set(await inspect(f));
                                            if (!title || title === item?.file.name)
                                                name(f.name);
                                        });
                                } })] }), _jsx("small", { children: "TXT UTF-8 \u0434\u043E 1 \u041C\u0411 \u00B7 JPG, PNG, WebP \u0434\u043E 10 \u041C\u0411 \u00B7 MP4, WebM \u0434\u043E 100 \u041C\u0411" }), item && (_jsxs(_Fragment, { children: [_jsx(Attachment, { preview: item.file, file: item.file }), item.text && (_jsxs("details", { children: [_jsx("summary", { children: "\u0418\u0441\u0445\u043E\u0434\u043D\u044B\u0439 \u0442\u0435\u043A\u0441\u0442" }), _jsx("p", { children: item.text })] })), _jsx("button", { type: "button", onClick: () => set(undefined), children: "\u0423\u0431\u0440\u0430\u0442\u044C \u0444\u0430\u0439\u043B" })] })), _jsxs("label", { children: ["\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435", _jsx("input", { required: true, value: title, onChange: (e) => name(e.target.value) })] }), _jsxs("label", { children: [item ? "Описание или расшифровка" : "Текст инструкции", _jsx("textarea", { required: !item, rows: 5, value: source, onChange: (e) => text(e.target.value) })] }), _jsx("p", { children: "\u0420\u0430\u0437\u0434\u0435\u043B\u044F\u0439\u0442\u0435 \u0443\u0447\u0435\u0431\u043D\u044B\u0435 \u0431\u043B\u043E\u043A\u0438 \u043F\u0443\u0441\u0442\u043E\u0439 \u0441\u0442\u0440\u043E\u043A\u043E\u0439. \u041F\u043E\u0441\u043B\u0435 \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u0438\u044F \u043F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u0438 \u0443\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u0435 \u043A\u0430\u0436\u0434\u044B\u0439 \u0431\u043B\u043E\u043A." }), _jsx("button", { className: "primary", children: "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B" })] }), busy && _jsx("p", { role: "status", children: "\u041E\u0431\u0440\u0430\u0431\u043E\u0442\u043A\u0430\u2026" }), error && _jsx("p", { role: "alert", children: error })] }));
}
