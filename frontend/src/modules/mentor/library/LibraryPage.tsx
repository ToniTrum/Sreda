import { useState, useEffect } from "react";
import type { Block, Material } from "../../../shared/library";
import * as library from "../../../shared/localLibrary";

type Commit = (operation: () => Material[]) => boolean;

function Editor({
  block,
  number,
  commit,
}: {
  block: Block;
  number: number;
  commit: Commit;
}) {
  const [text, setText] = useState(block.text);
  return (
    <section
      id={"block-" + encodeURIComponent(block.id)}
      ref={(node) => {
        if (node && location.hash.slice(1) === node.id) node.scrollIntoView();
      }}
    >
      <strong>Блок {number}</strong>{" "}
      <small>{block.approved ? "Утверждён" : "Черновик"}</small>
      <details>
        <summary>Фрагмент источника</summary>
        <p>{block.excerpt}</p>
      </details>
      {block.approved ? (
        <p>{block.text}</p>
      ) : (
        <>
          <textarea
            aria-label={"Текст блока " + number}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <button
            className="primary"
            disabled={!text.trim() || text === block.text}
            onClick={() => commit(() => library.revise(block, text, false))}
          >
            Сохранить
          </button>
          <button
            className="primary"
            disabled={!text.trim()}
            onClick={() => commit(() => library.revise(block, text, true))}
          >
            Утвердить
          </button>
        </>
      )}
    </section>
  );
}

export function LibraryPage() {
  const [items, setItems] = useState<Material[]>();
  const [error, setError] = useState("");
  const commit: Commit = (operation) => {
    try {
      setItems(operation());
      setError("");
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка библиотеки");
      return false;
    }
  };
  useEffect(() => {
    commit(library.list);
  }, []);
  return (
    <div className="library">
      {error && <p role="alert">{error}</p>}
      <div className="homegrid">
        <form
          className="box"
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const data = new FormData(form);
            if (
              commit(() =>
                library.add(
                  String(data.get("title")),
                  String(data.get("source")),
                ),
              )
            )
              form.reset();
          }}
        >
          <h2>Новая инструкция</h2>
          <label>
            Название
            <input name="title" required />
          </label>
          <label>
            Текст инструкции
            <textarea rows={8} name="source" required aria-describedby="hint" />
          </label>
          <p id="hint">
            Разделите абзацы пустой строкой. Каждый станет отдельным учебным
            блоком.
          </p>
          <button className="primary">Подготовить черновики</button>
        </form>
        <article className="box">
          <h2>Материалы {items && <small>{items.length}</small>}</h2>
          {items?.length === 0 && (
            <p>Здесь появятся инструкции и блоки для проверки.</p>
          )}
          {items?.map((m) => (
            <article key={m.id}>
              <h3>{m.title}</h3>
              {m.blocks.map((block, i) => (
                <Editor
                  key={block.id}
                  block={block}
                  number={i + 1}
                  commit={commit}
                />
              ))}
            </article>
          ))}
        </article>
      </div>
    </div>
  );
}
