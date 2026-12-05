import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useRef, useState } from "react";
import { savePhoto } from "../../../shared/team";
async function thumbnail(file) {
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
        file.size > 5 * 1024 * 1024)
        throw Error("Выберите JPG, PNG или WebP до 5 МБ.");
    const bitmap = await createImageBitmap(file).catch(() => {
        throw Error("Не удалось открыть фото. Выберите другой файл.");
    });
    try {
        const canvas = document.createElement("canvas");
        const side = Math.min(bitmap.width, bitmap.height);
        canvas.width = canvas.height = Math.min(side, 256);
        const ctx = canvas.getContext("2d");
        if (!ctx)
            throw Error("Не удалось обработать фото.");
        ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL("image/webp", 0.85);
    }
    finally {
        bitmap.close();
    }
}
export function EmployeeAvatar({ person }) {
    return person.photo ? (_jsx("img", { className: "employee-avatar", src: person.photo, alt: "Фото · " + person.name })) : (_jsx("span", { className: "employee-avatar", "aria-hidden": "true", children: person.name
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((s) => s[0])
            .join("")
            .toUpperCase() }));
}
export function EmployeeHeader({ person }) {
    const input = useRef(null);
    const [photo, setPhoto] = useState(person.photo);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    async function change(file) {
        setBusy(true);
        setError("");
        try {
            const next = file ? await thumbnail(file) : undefined;
            if (!input.current)
                return;
            savePhoto(person.id, next);
            setPhoto(next);
        }
        catch (e) {
            setError(e instanceof DOMException
                ? "Не удалось сохранить фото в браузере."
                : e instanceof Error
                    ? e.message
                    : "Ошибка сохранения.");
        }
        finally {
            setBusy(false);
        }
    }
    return (_jsxs("header", { className: "employee-header", children: [_jsx(EmployeeAvatar, { person: { ...person, photo } }), _jsxs("div", { children: [_jsx("h2", { children: person.name }), _jsx("p", { children: person.position }), _jsx("input", { hidden: true, ref: input, type: "file", accept: "image/jpeg,image/png,image/webp", onChange: (e) => {
                            const file = e.target.files?.[0];
                            e.target.value = "";
                            if (file)
                                void change(file);
                        } }), _jsxs("div", { className: "photo-actions", children: [_jsx("button", { className: "secondary", disabled: busy, onClick: () => input.current?.click(), children: busy ? "Сохранение…" : photo ? "Заменить фото" : "Добавить фото" }), photo && (_jsx("button", { disabled: busy, onClick: () => change(), children: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0444\u043E\u0442\u043E" }))] }), _jsx("small", { children: "JPG, PNG \u0438\u043B\u0438 WebP \u0434\u043E 5 \u041C\u0411" }), error && _jsx("p", { role: "alert", children: error })] })] }));
}
