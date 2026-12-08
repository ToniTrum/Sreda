import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import Markdown from "react-markdown";
import { request } from "../../../shared/api/client";
import { useRef, useState } from "react";
import { Generator } from "./Generator";
import { blocks } from "../../../shared/api/practice";
import { materials } from "../../../shared/api/platform";
import { Action, Remote } from "../../../shared/Remote";
import { prepare } from "../../../shared/library";
import { importText } from "../../../shared/api/platform";
import { list } from "../../../shared/localLibrary";
const mediaFormats = ".jpg,.jpeg,.png,.gif,.webp,.mp4,.webm,.mov";
function publish(material) {
    return importText({ ...material, blocks: material.blocks.map(b => ({ ...b, approved: true })) });
}
export function LibraryPage() {
    const uploads = useRef(new WeakMap());
    const [files, setFiles] = useState([]);
    const [draft, setDraft] = useState();
    const [legacy] = useState(() => { try {
        return list();
    }
    catch {
        return [];
    } });
    const [message, setMessage] = useState("");
    const [revision, refresh] = useState(0);
    return _jsxs(_Fragment, { children: [_jsxs("section", { className: "box", children: [_jsx("h2", { children: "\u0414\u0430\u043D\u043D\u044B\u0435 \u0441\u0435\u0440\u0432\u0435\u0440\u0430" }), _jsx(Remote, { load: () => Promise.all([materials(), blocks()]), children: ([sources, lessons]) => _jsxs(_Fragment, { children: [sources.map(m => _jsxs("details", { children: [_jsx("summary", { children: m.title }), _jsx("div", { className: "bodytext", children: _jsx(Markdown, { children: m.raw_text }) })] }, m.id)), _jsx("h3", { children: "\u041E\u043F\u0443\u0431\u043B\u0438\u043A\u043E\u0432\u0430\u043D\u043D\u044B\u0435 \u0431\u043B\u043E\u043A\u0438" }), lessons.length ? lessons.map(b => _jsxs("details", { children: [_jsx("summary", { children: b.title }), _jsx("div", { className: "bodytext", children: _jsx(Markdown, { children: b.theory_markdown }) })] }, b.id)) : _jsx("p", { children: "\u041F\u043E\u043A\u0430 \u043D\u0435\u0442 \u0431\u043B\u043E\u043A\u043E\u0432." })] }) }, revision)] }), _jsx(Generator, { changed: () => refresh(v => v + 1) }), _jsxs("section", { className: "box", children: [_jsx("h2", { children: "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0443\u0447\u0435\u0431\u043D\u044B\u0439 \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B" }), _jsx("p", { children: "\u0420\u0430\u0437\u0434\u0435\u043B\u0438\u0442\u0435 \u0442\u0435\u043A\u0441\u0442 \u043D\u0430 \u0431\u043B\u043E\u043A\u0438 \u043F\u0443\u0441\u0442\u044B\u043C\u0438 \u0441\u0442\u0440\u043E\u043A\u0430\u043C\u0438. \u0412\u044B\u0431\u0440\u0430\u043D\u043D\u044B\u0435 \u0437\u0434\u0435\u0441\u044C \u0444\u0430\u0439\u043B\u044B \u043F\u043E\u044F\u0432\u044F\u0442\u0441\u044F \u0432 \u043F\u0435\u0440\u0432\u043E\u043C \u0431\u043B\u043E\u043A\u0435." }), _jsxs("form", { onSubmit: event => {
                            event.preventDefault();
                            const fields = new FormData(event.currentTarget);
                            const title = String(fields.get("title"));
                            const source = String(fields.get("source"));
                            try {
                                setDraft(prepare(title, files.length && !source.trim() ? title : source));
                                setMessage("");
                            }
                            catch (error) {
                                setMessage(error.message);
                            }
                        }, children: [_jsxs("label", { children: ["\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435", _jsx("input", { className: "input", name: "title", required: true })] }), _jsxs("label", { children: ["\u0418\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u044F \u0438 \u0432\u0438\u0434\u0435\u043E", _jsx("input", { className: "input", type: "file", multiple: true, accept: mediaFormats, onChange: event => setFiles(Array.from(event.currentTarget.files ?? [])) })] }), _jsxs("label", { children: ["\u0422\u0435\u043A\u0441\u0442 \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B\u0430", _jsx("textarea", { className: "input", name: "source", required: !files.length, rows: 8 })] }), _jsx("button", { className: "secondary", children: "\u041F\u043E\u0434\u0433\u043E\u0442\u043E\u0432\u0438\u0442\u044C \u0431\u043B\u043E\u043A\u0438" })] }), message && _jsx("p", { role: "status", children: message }), draft && _jsx(Action, { label: "\u0423\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044C \u0438 \u043E\u043F\u0443\u0431\u043B\u0438\u043A\u043E\u0432\u0430\u0442\u044C", save: async (fields) => {
                            const blocks = [];
                            for (const block of draft.blocks) {
                                const media_items = [];
                                const attachments = block.id === draft.blocks[0].id ? files : fields.getAll(block.id);
                                for (const file of attachments) {
                                    if (!(file instanceof File) || !file.name)
                                        continue;
                                    let item = uploads.current.get(file);
                                    if (!item) {
                                        const form = new FormData();
                                        form.append("file", file);
                                        item = await request("media/upload", { method: "POST", form });
                                        uploads.current.set(file, item);
                                    }
                                    media_items.push(item);
                                }
                                blocks.push({ ...block, media_items });
                            }
                            await publish({ ...draft, blocks });
                            setDraft(undefined);
                            window.location.reload();
                        }, children: draft.blocks.map((b, i) => _jsxs("div", { children: [_jsxs("label", { children: ["\u0411\u043B\u043E\u043A ", i + 1, _jsx("textarea", { className: "input", value: b.text, required: true, onChange: event => setDraft({
                                                ...draft, blocks: draft.blocks.map(item => item.id === b.id ? { ...item, text: event.target.value } : item)
                                            }) })] }), i === 0 ? files.length > 0 && _jsx("ul", { children: files.map((file, index) => _jsx("li", { children: file.name }, index)) }) :
                                    _jsxs("label", { children: ["\u0418\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u044F \u0438 \u0432\u0438\u0434\u0435\u043E \u0434\u043B\u044F \u0431\u043B\u043E\u043A\u0430 ", i + 1, _jsx("input", { type: "file", name: b.id, multiple: true, accept: mediaFormats })] })] }, b.id)) }, draft.id), legacy.map(m => _jsxs("details", { children: [_jsxs("summary", { children: ["\u041F\u0440\u0435\u0436\u043D\u0438\u0439 \u043B\u043E\u043A\u0430\u043B\u044C\u043D\u044B\u0439 \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B \u00B7 ", m.title] }), _jsx(Action, { label: "\u041F\u0435\u0440\u0435\u043D\u0435\u0441\u0442\u0438 \u0442\u0435\u043A\u0441\u0442 \u0438 \u0431\u043B\u043E\u043A\u0438 \u0432 \u0431\u0430\u0437\u0443", save: async () => { await publish(m); window.location.reload(); }, children: _jsx("p", { children: "\u0411\u0443\u0434\u0443\u0442 \u043E\u043F\u0443\u0431\u043B\u0438\u043A\u043E\u0432\u0430\u043D\u044B \u0432\u0441\u0435 \u0431\u043B\u043E\u043A\u0438 \u044D\u0442\u043E\u0433\u043E \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B\u0430." }) })] }, m.id))] })] });
}
