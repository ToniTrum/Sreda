import { useRef, useState } from "react";
import { savePhoto, type Employee } from "../../../shared/team";

async function thumbnail(file: File) {
  if (
    !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
    file.size > 5 * 1024 * 1024
  )
    throw Error("Выберите JPG, PNG или WebP до 5 МБ.");
  const bitmap = await createImageBitmap(file).catch(() => {
    throw Error("Не удалось открыть фото. Выберите другой файл.");
  });
  try {
    const canvas = document.createElement("canvas");
    const side = Math.min(bitmap.width, bitmap.height);
    canvas.width = canvas.height = Math.min(side, 256);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw Error("Не удалось обработать фото.");
    ctx.drawImage(
      bitmap,
      (bitmap.width - side) / 2,
      (bitmap.height - side) / 2,
      side,
      side,
      0,
      0,
      canvas.width,
      canvas.height,
    );
    return canvas.toDataURL("image/webp", 0.85);
  } finally {
    bitmap.close();
  }
}

export function EmployeeAvatar({ person }: { person: Employee }) {
  return person.photo ? (
    <img
      className="employee-avatar"
      src={person.photo}
      alt={"Фото · " + person.name}
    />
  ) : (
    <span className="employee-avatar" aria-hidden="true">
      {person.name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((s) => s[0])
        .join("")
        .toUpperCase()}
    </span>
  );
}

export function EmployeeHeader({ person }: { person: Employee }) {
  const input = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState(person.photo);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function change(file?: File) {
    setBusy(true);
    setError("");
    try {
      const next = file ? await thumbnail(file) : undefined;
      if (!input.current) return;
      savePhoto(person.id, next);
      setPhoto(next);
    } catch (e) {
      setError(
        e instanceof DOMException
          ? "Не удалось сохранить фото в браузере."
          : e instanceof Error
            ? e.message
            : "Ошибка сохранения.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <header className="employee-header">
      <EmployeeAvatar person={{ ...person, photo }} />
      <div>
        <h2>{person.name}</h2>
        <p>{person.position}</p>
        <input
          hidden
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void change(file);
          }}
        />
        <div className="photo-actions">
          <button
            className="secondary"
            disabled={busy}
            onClick={() => input.current?.click()}
          >
            {busy ? "Сохранение…" : photo ? "Заменить фото" : "Добавить фото"}
          </button>
          {photo && (
            <button disabled={busy} onClick={() => change()}>
              Удалить фото
            </button>
          )}
        </div>
        <small>JPG, PNG или WebP до 5 МБ</small>
        {error && <p role="alert">{error}</p>}
      </div>
    </header>
  );
}
