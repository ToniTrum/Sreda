import { AIGenerator } from "../library/AIGenerator";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Action, Remote } from "../../../shared/Remote";
import { roadmap } from "../../../shared/api/platform";
import { blocks, users } from "../../../shared/api/practice";
import { request } from "../../../shared/api/client";

export function TaskBuilder() {
  const [blockId, setBlockId] = useState("");
  const [recipients, setRecipients] = useState<{id: string; name: string; status: string}[]>([]);
  const [audienceStatus, setAudienceStatus] = useState("");
  useEffect(() => {
    let active = true;
    setRecipients([]);
    if (!blockId) return;
    setAudienceStatus("Загрузка назначений…");
    users().then(async people => (await Promise.all(people.map(async person => {
      const step = (await roadmap(person.id)).steps.find(s => s.block_id === blockId);
      return step ? [{ id: person.id, name: person.full_name, status: step.status }] : [];
    }))).flat())
      .then(rows => {
        if (!active) return;
        setRecipients(rows);
        setAudienceStatus(rows.length ? "" : "Этот блок пока никому не назначен.");
      })
      .catch(error => { if (active) setAudienceStatus(error.message); });
    return () => { active = false; };
  }, [blockId]);
  const [kind, setKind] = useState("single_choice");
  const [choices, setChoices] = useState(["", ""]);
  const [correct, setCorrect] = useState(0);
  const [published, setPublished] = useState("");
  const [version, setVersion] = useState(0);

  async function publish(data: FormData) {
    const field = (name: string) => String(data.get(name) || "").trim();
    const question = field("question");
    if (!question) throw Error("Введите вопрос.");
    const options = choices.map((text, i) => ({ id: String(i + 1), text: text.trim() }));
    if (kind === "single_choice" && (options.some(o => !o.text) || new Set(options.map(o => o.text)).size !== options.length))
      throw Error("Заполните все варианты и проверьте, что они различаются.");
    if (kind === "text" && (!field("reference") || !field("criteria")))
      throw Error("Укажите эталонный ответ и критерии проверки.");
    await request("/tasks", { method: "POST", json: {
      id: crypto.randomUUID(), block_id: field("block"), question, task_type: kind === "text" ? "oral_exam" : kind,
      competency_id: field("competency"),
      payload: kind === "single_choice" ? { options } : {},
      reference_answer: kind === "single_choice" ? { selected: options[correct].id } : { text: field("reference") },
      criteria: kind === "text" ? field("criteria").split("\n").map(line => line.trim()).filter(Boolean) : [],
      max_attempts: Number(field("attempts")),
    }});
    setPublished(question);
    setChoices(["", ""]);
    setCorrect(0);
    setVersion(v => v + 1);
  }

  return <><AIGenerator onPublished={()=>setVersion(v=>v+1)} /><section className="box">
    <p>Выберите учебный блок. Задание появится в «Моём пути» у сотрудников, которым назначен этот блок.</p>
    <Remote key={version} load={blocks}>{list => list.length ? <Action key={version} label="Опубликовать задание" save={publish}>
      <label>Учебный блок<select className="input" name="block" required value={blockId} onChange={e => setBlockId(e.target.value)}>
        <option value="" disabled>Выберите блок</option>
        {list.map(b => <option key={b.id} value={b.id}>{b.module_title} · {b.title}</option>)}
      </select></label>
      {blockId && <div>
        <strong>Кому назначен блок</strong>
        <p role="status">{audienceStatus}</p>
        {recipients.map(person => <p key={person.id}>
          <Link to={"/employee?employee=" + encodeURIComponent(person.id) + "#lesson/" + encodeURIComponent(blockId)}>
            {person.name}
          </Link> · {person.status === "locked" ? "откроется после предыдущего шага" : "может открыть блок"}
        </p>)}
        <Link to="/mentor/roadmaps">Настроить и назначить маршрут</Link>
      </div>}
      <label>Тип задания<select className="input" value={kind} onChange={e => setKind(e.target.value)}>
        <option value="single_choice">Тест с одним правильным ответом</option>
        <option value="text">Развёрнутый ответ с проверкой на сервере</option>
      </select></label>
      <label>Проверяемая компетенция<input className="input" name="competency" required maxLength={100} pattern=".*\S.*" /></label>
      <label>Вопрос<textarea className="input" name="question" required /></label>
      {kind === "single_choice" ? <fieldset><legend>Варианты ответа</legend>
        <p>Отметьте один правильный вариант.</p>
        {choices.map((value, i) => <div className="inline" key={i}>
          <input type="radio" name="correct" checked={correct === i} onChange={() => setCorrect(i)} aria-label={`Правильный вариант ${i+1}`} />
          <input className="input" required aria-label={`Вариант ${i+1}`} value={value}
            onChange={e => setChoices(choices.map((old,j) => i === j ? e.target.value : old))} />
          {choices.length > 2 && <button type="button" className="quiet" aria-label={`Удалить вариант ${i+1}`} onClick={() => {
            setChoices(choices.filter((_, j) => i !== j));
            setCorrect(correct === i ? 0 : correct > i ? correct - 1 : correct);
          }}>×</button>}
        </div>)}
        <button type="button" className="secondary" onClick={() => setChoices([...choices, ""])}>Добавить вариант</button>
      </fieldset> : <>
        <label>Эталонный ответ<textarea className="input" name="reference" required /></label>
        <label>Критерии проверки, каждый с новой строки<textarea className="input" name="criteria" required /></label>
      </>}
      <label>Количество попыток<input className="input" type="number" min="1" max="20" defaultValue="3" name="attempts" required /></label>
    </Action> : <p>Сначала создайте учебный блок в библиотеке.</p>}</Remote>
    {published && <p role="status">Опубликовано задание «{published}».</p>}
    <Link to="/mentor/review">История ответов и проверок →</Link>
  </section></>;
}
