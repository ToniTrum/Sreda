import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { accept, inspect, editMaterial, removeMaterial } from '../../../shared/api/materials';
export function MaterialActions({ m, saved }) {
    const [mode, set] = useState('idle');
    const [source, text] = useState(m.source);
    const [file, attach] = useState();
    const [busy, wait] = useState(false);
    const [error, fail] = useState('');
    function reset() { set('idle'); attach(undefined); text(m.source); fail(''); }
    async function run(fn) {
        wait(true);
        fail('');
        try {
            const result = await fn();
            if (result !== undefined) {
                reset();
                saved(result);
            }
        }
        catch (e) {
            fail(e instanceof Error ? e.message : 'Ошибка сохранения');
        }
        finally {
            wait(false);
        }
    }
    const current = file === undefined ? m.file : file;
    const rebuild = source !== m.source || file !== undefined;
    if (mode === 'idle')
        return _jsxs("div", { children: [_jsx("button", { className: "secondary", onClick: () => { text(m.source); set('edit'); }, children: "\u0420\u0435\u0434\u0430\u043A\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B" }), _jsx("button", { onClick: () => set('delete'), children: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B" })] });
    return _jsxs("form", { onSubmit: e => { e.preventDefault(); const title = String(new FormData(e.currentTarget).get('title')); void run(() => mode === 'delete' ? removeMaterial(m) : editMaterial(m, title, source, file)); }, children: [_jsxs("fieldset", { disabled: busy, style: { minWidth: 0 }, children: [_jsx("legend", { children: mode === 'delete' ? 'Удалить «' + m.title + '»?' : 'Редактирование материала' }), mode === 'delete' ? _jsx("p", { children: "\u041C\u0430\u0442\u0435\u0440\u0438\u0430\u043B, \u0432\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \u0438 \u0432\u0441\u0435 \u0435\u0433\u043E \u0431\u043B\u043E\u043A\u0438 \u0431\u0443\u0434\u0443\u0442 \u0443\u0434\u0430\u043B\u0435\u043D\u044B. \u041E\u0442\u043C\u0435\u043D\u0438\u0442\u044C \u0443\u0434\u0430\u043B\u0435\u043D\u0438\u0435 \u043F\u043E\u0441\u043B\u0435 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u044F \u043D\u0435\u043B\u044C\u0437\u044F." }) : _jsxs(_Fragment, { children: [_jsxs("label", { children: ["\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B\u0430", _jsx("input", { name: "title", defaultValue: m.title, required: true })] }), _jsxs("label", { children: ["\u0422\u0435\u043A\u0441\u0442 \u0438\u043B\u0438 \u043E\u043F\u0438\u0441\u0430\u043D\u0438\u0435", _jsx("textarea", { value: source, onChange: e => text(e.target.value) })] }), _jsxs("label", { children: ["\u041D\u043E\u0432\u043E\u0435 \u0432\u043B\u043E\u0436\u0435\u043D\u0438\u0435", _jsx("input", { type: "file", accept: accept, onChange: e => { const f = e.target.files?.[0]; e.target.value = ''; if (f)
                                            void run(async () => { const item = await inspect(f); attach(item.file); if (item.text)
                                                text(item.text);
                                            else if (source === current?.name)
                                                text(f.name); }); } })] }), current && _jsxs("p", { children: [current.name, " ", _jsx("button", { type: "button", onClick: () => { attach(null); if (source === current.name)
                                            text(''); }, children: "\u0423\u0431\u0440\u0430\u0442\u044C \u0432\u043B\u043E\u0436\u0435\u043D\u0438\u0435" })] }), rebuild && _jsxs("label", { children: [_jsx("input", { type: "checkbox", required: true }), " \u041F\u0435\u0440\u0435\u0441\u043E\u0437\u0434\u0430\u0442\u044C \u0431\u043B\u043E\u043A\u0438 \u043A\u0430\u043A \u0447\u0435\u0440\u043D\u043E\u0432\u0438\u043A\u0438. \u041F\u0440\u0430\u0432\u043A\u0438 \u0431\u043B\u043E\u043A\u043E\u0432, \u043E\u0442\u043C\u0435\u0442\u043A\u0438 \u0443\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u044F \u0438 \u043F\u0440\u0438\u0432\u044F\u0437\u043A\u0438 \u043A\u043E\u043C\u043F\u0435\u0442\u0435\u043D\u0446\u0438\u0439 \u043F\u043E\u0442\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044F \u0432\u043D\u0435\u0441\u0442\u0438 \u0437\u0430\u043D\u043E\u0432\u043E."] })] }), _jsx("button", { className: "primary", children: mode === 'delete' ? 'Подтвердить удаление' : 'Сохранить материал' }), _jsx("button", { type: "button", onClick: reset, children: "\u041E\u0442\u043C\u0435\u043D\u0438\u0442\u044C" })] }), error && _jsx("p", { role: "alert", children: error })] });
}
