import { useEffect, useReducer, useRef, useState } from "react";
import { loadTeam } from "../team";
export function useSupport() {
    const [, refresh] = useReducer((n) => n + 1, 0);
    const [message, set] = useState("");
    const pending = useRef(false);
    useEffect(() => {
        window.addEventListener("storage", refresh);
        refresh();
        return () => window.removeEventListener("storage", refresh);
    }, []);
    async function submit(e, save) {
        e.preventDefault();
        if (pending.current)
            return;
        const form = e.currentTarget, data = new FormData(form);
        pending.current = true;
        try {
            await save((k) => String(data.get(k) ?? "").trim());
            form.reset();
            set("Сохранено в этом браузере.");
            refresh();
        }
        catch (err) {
            set(err instanceof Error ? err.message : "Ошибка сохранения.");
        }
        finally {
            pending.current = false;
        }
    }
    try {
        return { team: loadTeam(), message, submit };
    }
    catch {
        return { team: null, message: "Ошибка чтения обращений.", submit };
    }
}
