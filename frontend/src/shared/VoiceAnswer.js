import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef, useState } from "react";
import { request } from "./api/client";
export function VoiceAnswer({ disabled, onText, onBusy }) {
    const [recording, setRecording] = useState(false);
    const [working, setWorking] = useState(false);
    const [error, setError] = useState("");
    const [audio, setAudio] = useState();
    const recorder = useRef(null);
    const stream = useRef(null);
    const timer = useRef(undefined);
    const mounted = useRef(true);
    const supported = typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getUserMedia;
    useEffect(() => { mounted.current = true; return () => { mounted.current = false; clearTimeout(timer.current); if (recorder.current?.state === "recording")
        recorder.current.stop(); stream.current?.getTracks().forEach(t => t.stop()); }; }, []);
    useEffect(() => () => { if (audio)
        URL.revokeObjectURL(audio.url); }, [audio]);
    function stop() { if (recorder.current?.state === "recording")
        recorder.current.stop(); }
    async function start() {
        setError("");
        setWorking(true);
        onBusy(true);
        try {
            const media = await navigator.mediaDevices.getUserMedia({ audio: true });
            if (!mounted.current) {
                media.getTracks().forEach(t => t.stop());
                return;
            }
            stream.current = media;
            const mime = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"].find(t => MediaRecorder.isTypeSupported(t));
            if (!mime)
                throw new Error("Браузер не поддерживает запись в нужном формате. Напишите ответ.");
            const rec = new MediaRecorder(media, { mimeType: mime });
            recorder.current = rec;
            const chunks = [];
            rec.ondataavailable = e => { if (e.data.size)
                chunks.push(e.data); };
            rec.onerror = () => { setError("Не удалось записать звук. Попробуйте ещё раз."); stop(); };
            rec.onstop = () => {
                clearTimeout(timer.current);
                media.getTracks().forEach(t => t.stop());
                if (!mounted.current)
                    return;
                const blob = new Blob(chunks, { type: mime });
                setAudio({ blob, url: URL.createObjectURL(blob), extension: mime.includes("mp4") ? "mp4" : mime.includes("ogg") ? "ogg" : "webm" });
                setRecording(false);
                onBusy(false);
            };
            rec.start();
            setRecording(true);
            timer.current = setTimeout(stop, 120000);
        }
        catch (e) {
            stream.current?.getTracks().forEach(t => t.stop());
            setError(e.name === "NotAllowedError" ? "Нет доступа к микрофону. Разрешите доступ в браузере или напишите ответ." : e.message);
            onBusy(false);
        }
        finally {
            setWorking(false);
        }
    }
    return _jsxs("div", { className: "space", children: [_jsx("p", { className: "small", children: "\u0417\u0430\u043F\u0438\u0448\u0438\u0442\u0435 \u043E\u0442\u0432\u0435\u0442 \u0434\u043E 2 \u043C\u0438\u043D\u0443\u0442. \u0414\u043B\u044F \u0440\u0430\u0441\u043F\u043E\u0437\u043D\u0430\u0432\u0430\u043D\u0438\u044F \u0437\u0430\u043F\u0438\u0441\u044C \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u044F\u0435\u0442\u0441\u044F \u0441\u0435\u0440\u0432\u0438\u0441\u0443 \u043E\u0431\u0440\u0430\u0431\u043E\u0442\u043A\u0438 \u0440\u0435\u0447\u0438; \u043F\u0435\u0440\u0435\u0434 \u043E\u0446\u0435\u043D\u043A\u043E\u0439 \u043F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u0442\u0435\u043A\u0441\u0442." }), !supported ? _jsx("p", { children: "\u0417\u0430\u043F\u0438\u0441\u044C \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0430. \u041E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u0441\u0430\u0439\u0442 \u0447\u0435\u0440\u0435\u0437 HTTPS \u0438\u043B\u0438 localhost \u0432 \u0431\u0440\u0430\u0443\u0437\u0435\u0440\u0435 \u0441 \u043F\u043E\u0434\u0434\u0435\u0440\u0436\u043A\u043E\u0439 \u043C\u0438\u043A\u0440\u043E\u0444\u043E\u043D\u0430; \u043F\u0438\u0441\u044C\u043C\u0435\u043D\u043D\u044B\u0439 \u0432\u0432\u043E\u0434 \u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D \u043D\u0438\u0436\u0435." }) : _jsx("button", { className: "secondary", disabled: working || (disabled && !recording), onClick: recording ? stop : start, children: recording ? "Остановить запись" : "Записать ответ" }), recording && _jsx("p", { role: "status", children: "\u0418\u0434\u0451\u0442 \u0437\u0430\u043F\u0438\u0441\u044C\u2026" }), audio && !recording && _jsxs(_Fragment, { children: [_jsx("audio", { controls: true, src: audio.url }), _jsx("button", { className: "secondary", disabled: disabled || working, onClick: async () => {
                            setWorking(true);
                            onBusy(true);
                            setError("");
                            try {
                                const form = new FormData();
                                form.append("file", audio.blob, "answer." + audio.extension);
                                const result = await request("ai/transcribe", { method: "POST", form, timeoutMs: 90000 });
                                if (mounted.current)
                                    onText(result.text);
                            }
                            catch (e) {
                                if (mounted.current)
                                    setError(e.message);
                            }
                            finally {
                                if (mounted.current) {
                                    setWorking(false);
                                    onBusy(false);
                                }
                            }
                        }, children: working ? "Распознаём…" : "Распознать запись" })] }), error && _jsx("p", { role: "alert", children: error })] });
}
