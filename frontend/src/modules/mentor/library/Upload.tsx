import { useState } from "react";
import { accept, inspect, createMaterial } from "../../../shared/api/materials";
import { Attachment } from "../../../shared/Attachment";
import type { Material } from "../../../shared/library";
export function Upload({ saved }: { saved: (items: Material[]) => void }) {
  const [item, set] = useState<Awaited<ReturnType<typeof inspect>>>();
  const [busy, wait] = useState(false);
  const [error, fail] = useState("");
  const [title, name] = useState("");
  const [source, text] = useState("");
  const run = async (fn: () => Promise<void>) => {
    wait(true);
    fail("");
    try {
      await fn();
    } catch (e) {
      fail(e instanceof Error ? e.message : "Ошибка обработки");
    } finally {
      wait(false);
    }
  };
  return (
    <form
      className="box"
      onSubmit={(e) => {
        e.preventDefault();

        void run(async () => {
          saved(
            await createMaterial(
              title,
              [item?.text, source].filter(Boolean).join("\n\n"),
              item?.file,

            ),
          );
          set(undefined);
          name("");
          text("");
        });
      }}
    >
      <h2>Новый материал</h2>
      <fieldset disabled={busy} style={{ border: 0, minWidth: 0, padding: 0 }}>
        <label>
          Прикрепить видео, изображение или TXT
          <input
            type="file"
            accept={accept}
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f)
                void run(async () => {
                  set(await inspect(f));
                  if (!title || title === item?.file.name) name(f.name);
                });
            }}
          />
        </label>
        <small>
          TXT UTF-8 до 1 МБ · JPG, PNG, WebP до 10 МБ · MP4, WebM до 100 МБ
        </small>
        {item && (
          <>
            <Attachment preview={item.file} file={item.file} />
            {item.text && (
              <details>
                <summary>Исходный текст</summary>
                <p>{item.text}</p>
              </details>
            )}
            <button type="button" onClick={() => set(undefined)}>
              Убрать файл
            </button>
          </>
        )}
        <label>
          Название
          <input
            required
            value={title}
            onChange={(e) => name(e.target.value)}
          />
        </label>
        <label>
          {item ? "Описание или расшифровка" : "Текст инструкции"}
          <textarea
            required={!item}
            rows={5}
            value={source}
            onChange={(e) => text(e.target.value)}
          />
        </label>
        <p>
          Разделяйте учебные блоки пустой строкой. После добавления проверьте и утвердите каждый блок.</p>
        <button className="primary">Добавить материал</button>
        
      </fieldset>
      {busy && <p role="status">Обработка…</p>}
      {error && <p role="alert">{error}</p>}
    </form>
  );
}

