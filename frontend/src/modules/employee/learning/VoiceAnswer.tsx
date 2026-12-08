import { useEffect, useRef, useState } from "react";

type Recognition = {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
};
type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};

export function VoiceAnswer({ value, change, disabled, submit }: {
  value: string; change: (text: string) => void; disabled: boolean; submit: () => void;
}) {
  const recognition = useRef<Recognition | null>(null);
  const [recording, setRecording] = useState(false);
  const [error, fail] = useState("");
  const browser = window as SpeechWindow;
  const Speech = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
  useEffect(() => () => {
    const active = recognition.current;
    if (active) {
      active.onresult = active.onerror = active.onend = null;
      active.abort();
    }
  }, []);
  function dictate() {
    if (recognition.current) { recognition.current.stop(); return; }
    if (!Speech) return;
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
    } catch { fail("Не удалось включить микрофон. Можно ввести ответ вручную."); }
  }
  return <>
    <label className="word">Твой ответ<textarea className="input" rows={5} value={value}
      disabled={disabled} readOnly={recording} onChange={e => change(e.target.value)} /></label>
    <div className="actions">
      {Speech && <button className="secondary" disabled={disabled} aria-pressed={recording} onClick={dictate}>
        {recording ? "Остановить запись" : "Надиктовать ответ"}</button>}
      <button className="primary" disabled={disabled || recording || !value.trim()} onClick={submit}>Отправить ответ</button>
    </div>
    {!Speech && <p className="small">Голосовой ввод недоступен в этом браузере. Введи ответ с клавиатуры.</p>}
    {recording && <p className="hint" role="status">Идёт запись. Останови микрофон, чтобы отредактировать ответ.</p>}
    {error && <p role="alert">{error}</p>}
  </>;
}
