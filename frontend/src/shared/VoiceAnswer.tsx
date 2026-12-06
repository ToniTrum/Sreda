import { useEffect, useRef, useState } from "react";
import { request } from "./api/client";

export function VoiceAnswer({disabled,onText,onBusy}: {disabled:boolean;onText:(text:string)=>void;onBusy:(busy:boolean)=>void}) {
  const [recording,setRecording]=useState(false);
  const [working,setWorking]=useState(false);
  const [error,setError]=useState("");
  const [audio,setAudio]=useState<{blob:Blob;url:string;extension:string}>();
  const recorder=useRef<MediaRecorder | null>(null);
  const stream=useRef<MediaStream | null>(null);
  const timer=useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const mounted=useRef(true);
  const supported=typeof MediaRecorder!=="undefined" && !!navigator.mediaDevices?.getUserMedia;
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;clearTimeout(timer.current);if(recorder.current?.state==="recording")recorder.current.stop();stream.current?.getTracks().forEach(t=>t.stop());};},[]);
  useEffect(()=>()=>{if(audio) URL.revokeObjectURL(audio.url);},[audio]);
  function stop(){if(recorder.current?.state==="recording")recorder.current.stop();}
  async function start(){
    setError("");setWorking(true);onBusy(true);
    try {
      const media=await navigator.mediaDevices.getUserMedia({audio:true});
      if(!mounted.current){media.getTracks().forEach(t=>t.stop());return;}
      stream.current=media;
      const mime=["audio/webm;codecs=opus","audio/mp4","audio/ogg;codecs=opus"].find(t=>MediaRecorder.isTypeSupported(t));
      if(!mime)throw new Error("Браузер не поддерживает запись в нужном формате. Напишите ответ.");
      const rec=new MediaRecorder(media,{mimeType:mime});recorder.current=rec;
      const chunks:Blob[]=[];
      rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
      rec.onerror=()=>{setError("Не удалось записать звук. Попробуйте ещё раз.");stop();};
      rec.onstop=()=>{
        clearTimeout(timer.current);media.getTracks().forEach(t=>t.stop());
        if(!mounted.current)return;
        const blob=new Blob(chunks,{type:mime});
        setAudio({blob,url:URL.createObjectURL(blob),extension:mime.includes("mp4")?"mp4":mime.includes("ogg")?"ogg":"webm"});
        setRecording(false);onBusy(false);
      };
      rec.start();setRecording(true);timer.current=setTimeout(stop,120000);
    } catch(e){stream.current?.getTracks().forEach(t=>t.stop());setError((e as Error).name==="NotAllowedError"?"Нет доступа к микрофону. Разрешите доступ в браузере или напишите ответ.":(e as Error).message);onBusy(false);}
    finally{setWorking(false);}
  }
  return <div className="space">
    <p className="small">Запишите ответ до 2 минут. Для распознавания запись отправляется сервису обработки речи; перед оценкой проверьте текст.</p>
    {!supported?<p>Запись недоступна. Откройте сайт через HTTPS или localhost в браузере с поддержкой микрофона; письменный ввод доступен ниже.</p>:<button className="secondary" disabled={working || (disabled && !recording)} onClick={recording?stop:start}>{recording?"Остановить запись":"Записать ответ"}</button>}
    {recording && <p role="status">Идёт запись…</p>}
    {audio && !recording && <><audio controls src={audio.url}/><button className="secondary" disabled={disabled || working} onClick={async()=>{
      setWorking(true);onBusy(true);setError("");
      try{const form=new FormData();form.append("file",audio.blob,"answer."+audio.extension);const result=await request<{text:string}>("ai/transcribe",{method:"POST",form,timeoutMs:90000});if(mounted.current)onText(result.text);}
      catch(e){if(mounted.current)setError((e as Error).message);}finally{if(mounted.current){setWorking(false);onBusy(false);}}
    }}>{working?"Распознаём…":"Распознать запись"}</button></>}
    {error && <p role="alert">{error}</p>}
  </div>;
}
