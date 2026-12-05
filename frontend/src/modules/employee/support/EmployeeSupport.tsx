import { useSearchParams } from "react-router-dom";
import { Action, Remote } from "../../../shared/Remote";
import { users } from "../../../shared/api/practice";
import { field, post, roadmap, tickets } from "../../../shared/api/platform";

export function EmployeeSupport() {
  const [params, set] = useSearchParams();
  const id = params.get("employee") || "";
  return <main className="main">
    <h1>Вопрос наставнику</h1>
    <Remote load={users}>{people => <label>Сотрудник
      <select value={id} onChange={event => set({ employee: event.target.value })}>
        <option value="">Выберите сотрудника</option>
        {people.map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}
      </select>
    </label>}</Remote>
    {id && <Remote key={id} load={() => Promise.all([roadmap(id), tickets(id)])}>
      {([route, questions], refresh) => <>
        <Action label="Отправить вопрос" save={async data => {
          await post("support-requests", { employee_id: id, block_id: data.get("block") || null,
            question: [field(data, "question"), data.get("context")].filter(Boolean).join("\n\n") });
          refresh();
        }}>
          <label>Блок<select name="block"><option value="">Общий вопрос</option>
            {route.steps.map(s => <option value={s.block_id} key={s.block_id}>{s.block_title}</option>)}
          </select></label>
          <label>Вопрос<textarea name="question" required /></label>
          <label>Источники и предыдущие ответы помощника<textarea name="context" /></label>
        </Action>
        <h2>Мои обращения</h2>
        {!questions.length && <p>Вопросов пока нет.</p>}
        {questions.map(q => <article key={q.id}><h3>{q.question}</h3>
          <p>{q.assignee_name} · {q.answer || "Ожидает ответа"}</p></article>)}
      </>}
    </Remote>}
  </main>;
}
