import { useEffect, useRef, useState } from "react";
import { useApp } from "../../../app/providers";
import { request } from "../../../shared/api/client";
import { VoiceAnswer } from "../../../shared/VoiceAnswer";
import type { Task } from "../../../shared/types";
import { Card } from "../../../shared/ui";
type Exam = { session_id:string;employee_id:string;task_id:string;status:"in_progress"|"finished";turn_count:number;max_turns:number;messages:{role:string;text:string}[];score:number|null;passed:boolean|null;mistakes:string[];study_recommendations:string[];attempt_id:number|null };
export function ExamForm({task}:{task:Task}){
  const {user,refresh}=useApp();
  const key="sreda-exam:"+user.id+":"+task.id;
  const [session,setSession]=useState<Exam>();
  const [text,setText]=useState("");
  const [mode,setMode]=useState("text");
  const [busy,setBusy]=useState(false);
  const [voiceBusy,setVoiceBusy]=useState(false);
  const [error,setError]=useState("");
  const [loading,setLoading]=useState(true);
  const guard=useRef(false);
  const lastTurn=useRef<number | undefined>(undefined);
  const voiceKey=session?.turn_count ?? 0;
  function accept(value:Exam){
    if(value.employee_id!==user.id || value.task_id!==task.id) throw new Error("Сессия относится к другому заданию.");
    setSession(value);
    try{localStorage.setItem(key,value.session_id);}catch{/* Server start also resumes active sessions. */}
    if(lastTurn.current!==undefined && value.turn_count>lastTurn.current)setText("");
    lastTurn.current=value.turn_count;
  }
  useEffect(()=>{
    let active=true;
    let id:string|null=null;try{id=localStorage.getItem(key);}catch{}
    if(!id){setLoading(false);return;}
    request<Exam>("ai/oral-exam/"+encodeURIComponent(id)).then(value=>{if(active)accept(value);}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setLoading(false);});
    return()=>{active=false;};
  },[key]);
  async function act(start:boolean){
    if(guard.current)return;guard.current=true;setBusy(true);setError("");
    try {
      const value=await request<Exam>(start?"ai/oral-exam/start":"ai/oral-exam/"+session!.session_id+"/answer",{method:"POST",timeoutMs:150000,json:start?{employee_id:user.id,task_id:task.id,max_turns:3}:{answer_text:text.trim(),expected_turn:session!.turn_count}});
      accept(value);
      if(value.status==="finished")await refresh();
    }catch(e){setError((e as Error).message);}finally{guard.current=false;setBusy(false);}
  }
  return <Card title={task.question}>
    <p>Экзамен по материалу блока: до трёх ответов с уточняющими вопросами. Можно отвечать письменно или голосом. Результат и диалог увидит руководитель.</p>
    {loading?<p>Восстанавливаем экзамен…</p>:!session?<button className="primary" disabled={busy} onClick={()=>act(true)}>{busy?"Готовим вопрос…":"Начать / продолжить экзамен"}</button>:<>
      <div className="space" aria-live="polite">{session.messages.map((m,i)=><div className={m.role==="assistant"?"hint":"box"} key={i}><b>{m.role==="assistant"?"Экзаменатор":"Вы"}</b><p style={{whiteSpace:"pre-wrap"}}>{m.text}</p></div>)}</div>
      {session.status==="in_progress"?<>
        <p>Ответ {session.turn_count+1} из {session.max_turns}</p>
        <label>Способ ответа<select value={mode} disabled={busy || voiceBusy} onChange={e=>setMode(e.target.value)}><option value="text">Письменно</option><option value="voice">Устно</option></select></label>
        {mode==="voice" && <VoiceAnswer key={voiceKey} disabled={busy || voiceBusy} onBusy={setVoiceBusy} onText={value=>setText(old=>old?old+"\n"+value:value)}/>}
        <label>{mode==="voice"?"Проверьте распознанный ответ перед отправкой":"Ваш ответ"}<textarea className="input" rows={5} value={text} maxLength={8000} disabled={busy || voiceBusy} onChange={e=>setText(e.target.value)}/></label>
        <p className="small">{text.length} / 8000</p>
        <button className="primary" disabled={busy || voiceBusy || !text.trim() || text.length>8000} onClick={()=>act(false)}>{busy?"Экзаменатор проверяет…":"Отправить ответ"}</button>
      </>:<div className="hint" role="status"><h3>{session.passed?"Экзамен зачтён":"Нужно повторить материал"} · {session.score}/100</h3>
        {session.mistakes.length>0 && <><b>Что исправить</b><ul>{session.mistakes.map((v,i)=><li key={i}>{v}</li>)}</ul></>}
        {session.study_recommendations.length>0 && <><b>Что повторить</b><ul>{session.study_recommendations.map((v,i)=><li key={i}>{v}</li>)}</ul></>}
        <p>Результат сохранён и доступен руководителю.</p>
        {!session.passed && <button className="secondary" disabled={busy} onClick={()=>act(true)}>Попробовать ещё раз</button>}
      </div>}
    </>}
    {error && <p role="alert">{error}</p>}
  </Card>;
}

