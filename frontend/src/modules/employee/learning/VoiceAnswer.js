import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useRef, useState } from "react";
export function VoiceAnswer({ value, change, disabled, submit }) {
    const recognition = useRef(null);
    const [recording, setRecording] = useState(false);
    const [error, fail] = useState("");
    const browser = window;
    const Speech = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
    useEffect(() => () => {
        const active = recognition.current;
        if (active) {
            active.onresult = active.onerror = active.onend = null;
            active.abort();
        }
    }, []);
    function dictate() {
        if (recognition.current) {
            recognition.current.stop();
            return;
        }
        if (!Speech)
            return;
        fail("");
        try {
            const active = new Speech();
            active.lang = "ru-RU";
            active.continuous = true;
            active.interimResults = true;
            active.onresult = e => {
                const transcript = Array.from(e.results, result => result[0].transcript.trim()).join(" ");
                change([value.trimEnd(), transcript].filter(Boolean).join(" "));
            };
            active.onerror = e => fail(e.error === "not-allowed" ? "Доступ к микрофону запрещён. Можно ввести ответ вручную." : "Распознавание прервалось. Проверь текст или повтори запись.");
            active.onend = () => { recognition.current = null; setRecording(false); };
            active.start();
            recognition.current = active;
            setRecording(true);
        }
        catch {
            fail("Не удалось включить микрофон. Можно ввести ответ вручную.");
        }
    }
    return _jsxs(_Fragment, { children: [_jsxs("label", { className: "word", children: ["\u0422\u0432\u043E\u0439 \u043E\u0442\u0432\u0435\u0442", _jsx("textarea", { className: "input", rows: 5, value: value, disabled: disabled, readOnly: recording, onChange: e => change(e.target.value) })] }), _jsxs("div", { className: "actions", children: [Speech && _jsx("button", { className: "secondary", disabled: disabled, "aria-pressed": recording, onClick: dictate, children: recording ? "Остановить запись" : "Надиктовать ответ" }), _jsx("button", { className: "primary", disabled: disabled || recording || !value.trim(), onClick: submit, children: "\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u043E\u0442\u0432\u0435\u0442" })] }), !Speech && _jsx("p", { className: "small", children: "\u0413\u043E\u043B\u043E\u0441\u043E\u0432\u043E\u0439 \u0432\u0432\u043E\u0434 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D \u0432 \u044D\u0442\u043E\u043C \u0431\u0440\u0430\u0443\u0437\u0435\u0440\u0435. \u0412\u0432\u0435\u0434\u0438 \u043E\u0442\u0432\u0435\u0442 \u0441 \u043A\u043B\u0430\u0432\u0438\u0430\u0442\u0443\u0440\u044B." }), recording && _jsx("p", { className: "hint", role: "status", children: "\u0418\u0434\u0451\u0442 \u0437\u0430\u043F\u0438\u0441\u044C. \u041E\u0441\u0442\u0430\u043D\u043E\u0432\u0438 \u043C\u0438\u043A\u0440\u043E\u0444\u043E\u043D, \u0447\u0442\u043E\u0431\u044B \u043E\u0442\u0440\u0435\u0434\u0430\u043A\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u043E\u0442\u0432\u0435\u0442." }), error && _jsx("p", { role: "alert", children: error })] });
}
