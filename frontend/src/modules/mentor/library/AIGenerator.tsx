import { useEffect, useRef, useState } from "react";
import Markdown from "react-markdown";
import { request } from "../../../shared/api/client";

type DraftTask = { id: string; task_type: string; question: string; criteria: string[]; payload: { options?: {id:string;text:string}[]; items?: {id:string;text:string}[]; hint?: string }; reference_answer: {selected?:string;order?:string[];key_points?:string[]} };
type DraftBlock = {id:string;title:string;module_title:string;theory_markdown:string;source_section?:string;tasks:DraftTask[]};
type Draft = {material_id:string;blocks:DraftBlock[]};
const labels: Record<string,string> = {single_choice:"Выбор ответа",sequence:"Порядок действий",case:"Ситуационная задача",oral_exam:"Экзамен: устно или письменно"};
export function AIGenerator({onPublished}:{onPublished?:()=>void}) {
  const [restored] = useState<{source?:{id:string;title:string};draft?:Draft;published?:boolean}>(()=>{
    try {const value=JSON.parse(sessionStorage.getItem("sreda-ai-draft") || "{}");return value && value.source?.id && (!value.draft || Array.isArray(value.draft.blocks)) ? value : {}; } catch {return {};}
  });
  const lock=useRef(false);
  const [file,setFile] = useState<File>();
  const [source,setSource] = useState<{id:string;title:string} | undefined>(restored.source);
  const [draft,setDraft] = useState<Draft | undefined>(restored.draft);
  const [instructions,setInstructions] = useState("");
  const [count,setCount] = useState(3);
  const [busy,setBusy] = useState("");
  const [error,setError] = useState("");
  const [published,setPublished] = useState(restored.published ?? false);
  useEffect(()=>{try{sessionStorage.setItem("sreda-ai-draft",JSON.stringify({source,draft,published}));}catch{}},[source,draft,published]);
  function updateBlock(id:string,patch:Partial<DraftBlock>){setDraft(old=>old?{...old,blocks:old.blocks.map(b=>b.id===id?{...b,...patch}:b)}:old);}
  function updateTask(blockId:string,taskId:string,patch:Partial<DraftTask>){setDraft(old=>old?{...old,blocks:old.blocks.map(b=>b.id===blockId?{...b,tasks:b.tasks.map(t=>t.id===taskId?{...t,...patch}:t)}:b)}:old);}
  async function generate() {
    if(lock.current)return;lock.current=true;
    setError(""); setBusy("Загружаем и распознаём документ…");
    try {
      let material=source;
      if (!material) {
        if (!file) return;
        const form=new FormData(); form.append("file",file);
        material=await request<{id:string;title:string}>("materials/upload",{method:"POST",form});
        setSource(material);
      }
      setBusy("ИИ анализирует документ и составляет задания…");
      const result=await request<Draft>("ai/generate-blocks",{method:"POST",timeoutMs:150000,json:{material_id:material.id,max_blocks:count,save_to_db:false,instructions}});
      setDraft(result); setPublished(false);
    } catch(e) {setError((e as Error).message);} finally {setBusy("");lock.current=false;}
  }
  return <section className="box stack">
    <h2>Создать учебные блоки с ИИ</h2>
    <p>Загрузите PDF (включая сканы), TXT или Markdown. ИИ подберёт задания по содержанию. Перед публикацией проверьте конспект и правильные ответы.</p>
    <fieldset disabled={!!busy} style={{border:0,padding:0,minWidth:0}}>
      <label>Документ (до 10 МБ, 40 страниц PDF, до 60 000 символов текста)<input className="input" type="file" accept=".pdf,.txt,.md" onChange={e=>{const f=e.target.files?.[0];setFile(f);setSource(undefined);setDraft(undefined);setPublished(false);setError(f && f.size>10*1024*1024?"Файл больше 10 МБ":"");}} /></label>
      <label>Максимум блоков<input className="input" type="number" min={1} max={8} value={count} onChange={e=>setCount(Number(e.target.value))}/></label>
      <label>Пожелания ИИ<textarea className="input" rows={3} maxLength={2000} value={instructions} onChange={e=>setInstructions(e.target.value)} placeholder="Например: сделай акцент на действиях сотрудника и типичных ошибках"/></label>
      {source && <p>Источник сохранён: {source.title}</p>}
      <button className="primary" disabled={(!file && !source) || (file && file.size>10*1024*1024) || count<1 || count>8 || !Number.isInteger(count)} onClick={generate}>{draft?"Сгенерировать заново":"Создать задания"}</button>
    </fieldset>
    {busy && <p role="status">{busy} Не закрывайте страницу.</p>}
    {error && <p role="alert">{error}</p>}
    {draft && <>
      <h3>{published?"Опубликованные блоки":"Предпросмотр для руководителя"}</h3>
      {draft.blocks.map((block,i)=><article className="box" key={block.id}>
        <p>Блок {i+1} · {block.module_title}</p><h3>{block.title}</h3>
        {!published && <details><summary>Изменить название и конспект</summary><fieldset disabled={!!busy}>
          <label>Модуль<input className="input" maxLength={200} value={block.module_title} onChange={e=>updateBlock(block.id,{module_title:e.target.value})}/></label>
          <label>Название блока<input className="input" maxLength={200} value={block.title} onChange={e=>updateBlock(block.id,{title:e.target.value})}/></label>
          <label>Конспект<textarea className="input" rows={8} value={block.theory_markdown} onChange={e=>updateBlock(block.id,{theory_markdown:e.target.value})}/></label>
        </fieldset></details>}
        <Markdown>{block.theory_markdown}</Markdown>
        <p className="small">Источник: {block.source_section || source?.title}</p>
        {block.tasks.map((task,j)=><details key={task.id} open>
          <summary>{j+1}. {labels[task.task_type]} · {task.question}</summary>
          {task.payload.hint && <p>{task.payload.hint}</p>}
          {(task.payload.options || task.payload.items)?.map(item=><p key={item.id}>{item.text}{item.id===task.reference_answer.selected?" ✓ Правильный ответ":""}</p>)}
          {task.reference_answer.order && <p>Правильный порядок: {task.reference_answer.order.map(id=>task.payload.items?.find(x=>x.id===id)?.text || id).join(" → ")}</p>}
          {task.reference_answer.key_points && <><b>Эталон ответа</b><ul>{task.reference_answer.key_points.map((p,k)=><li key={k}>{p}</li>)}</ul></>}
          <p>Критерии: {task.criteria.join("; ")}</p>
          {!published && <details><summary>Редактировать задание</summary><fieldset disabled={!!busy}>
            <label>Вопрос<textarea className="input" value={task.question} maxLength={8000} onChange={e=>updateTask(block.id,task.id,{question:e.target.value})}/></label>
            {task.payload.options && <label>Правильный вариант<select className="input" value={task.reference_answer.selected} onChange={e=>updateTask(block.id,task.id,{reference_answer:{selected:e.target.value}})}>{task.payload.options.map(o=><option key={o.id} value={o.id}>{o.text}</option>)}</select></label>}
            {task.reference_answer.key_points && <label>Эталонные тезисы, каждый с новой строки<textarea className="input" rows={4} value={task.reference_answer.key_points.join("\n")} onChange={e=>updateTask(block.id,task.id,{reference_answer:{key_points:e.target.value.split("\n")}})}/></label>}
            <label>Критерии, каждый с новой строки<textarea className="input" value={task.criteria.join("\n")} onChange={e=>updateTask(block.id,task.id,{criteria:e.target.value.split("\n")})}/></label>
            {block.tasks.length>1 && <button className="quiet" onClick={()=>updateBlock(block.id,{tasks:block.tasks.filter(t=>t.id!==task.id)})}>Убрать задание из черновика</button>}
          </fieldset></details>}
        </details>)}
      </article>)}
      {!published && <button className="primary" disabled={!!busy} onClick={async()=>{
        if(lock.current)return;lock.current=true;
        setBusy("Публикуем блоки…");setError("");
        try {await request("ai/publish-blocks",{method:"POST",json:draft});setPublished(true);onPublished?.();}
        catch(e){setError((e as Error).message);}finally{setBusy("");lock.current=false;}
      }}>Утвердить и опубликовать {draft.blocks.length} блок(а)</button>}
      {published && <p role="status">Блоки и задания сохранены. Теперь их можно добавить в маршрут должности. <a href="/mentor/roadmaps">Настроить маршрут →</a></p>}
    </>}
  </section>;
}

