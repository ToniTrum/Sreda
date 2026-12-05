import {useState} from 'react'
import type {Material} from '../../../shared/library'
import {accept,inspect,editMaterial,removeMaterial} from '../../../shared/api/materials'
export function MaterialActions({m,saved}:{m:Material,saved:(message:string)=>void}){
 const [mode,set]=useState<'edit'|'delete'|'idle'>('idle')
 const [source,text]=useState(m.source)
 const [file,attach]=useState<File|null>()
 const [busy,wait]=useState(false)
 const [error,fail]=useState('')
 function reset(){set('idle');attach(undefined);text(m.source);fail('')}
 async function run(fn:()=>Promise<string|void>){
 wait(true);fail('')
 try{const result=await fn();if(result!==undefined){reset();saved(result)}}catch(e){fail(e instanceof Error?e.message:'Ошибка сохранения')}finally{wait(false)}
 }
 const current=file===undefined?m.file:file
 const rebuild=source!==m.source||file!==undefined
 if(mode==='idle')return <div><button className="secondary" onClick={()=>{text(m.source);set('edit')}}>Редактировать материал</button><button onClick={()=>set('delete')}>Удалить материал</button></div>
 return <form onSubmit={e=>{e.preventDefault();const title=String(new FormData(e.currentTarget).get('title'));void run(()=>mode==='delete'?removeMaterial(m):editMaterial(m,title,source,file))}}><fieldset disabled={busy} style={{minWidth:0}}><legend>{mode==='delete'?'Удалить «'+m.title+'»?':'Редактирование материала'}</legend>
 {mode==='delete'?<p>Материал, вложение и все его блоки будут удалены. Отменить удаление после подтверждения нельзя.</p>:<>
 <label>Название материала<input name="title" defaultValue={m.title} required/></label>
 <label>Текст или описание<textarea value={source} onChange={e=>text(e.target.value)}/></label>
 <label>Новое вложение<input type="file" accept={accept} onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)void run(async()=>{const item=await inspect(f);attach(item.file);if(item.text)text(item.text);else if(source===current?.name)text(f.name)})}}/></label>
 {current&&<p>{current.name} <button type="button" onClick={()=>{attach(null);if(source===current.name)text('')}}>Убрать вложение</button></p>}
 {rebuild&&<label><input type="checkbox" required/> Пересоздать блоки как черновики. Правки блоков, отметки утверждения и привязки компетенций потребуется внести заново.</label>}</>}
 <button className="primary">{mode==='delete'?'Подтвердить удаление':'Сохранить материал'}</button><button type="button" onClick={reset}>Отменить</button></fieldset>{error&&<p role="alert">{error}</p>}</form>
}
