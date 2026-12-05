export type MediaItem = { type: 'image' | 'video'; url: string; title: string; caption: string }

export interface Block {
  media_items?: MediaItem[]
  id: string
  excerpt: string
  text: string
  approved: boolean
}
export interface Material {
  file?: {storageId?:string,name:string,type:string}
  id: string
  title: string
  source: string
  blocks: Block[]
}

export function prepare(title: string, source: string): Material {
  if (!title.trim() || !source.trim()) throw Error('Введите название и текст инструкции.')
  const paragraphs = source.replace(/\r\n?/g, '\n').trim().split(/\n\s*\n/)
  return {
    id: crypto.randomUUID(), title: title.trim(), source,
    blocks: paragraphs.map(excerpt => ({
      id: crypto.randomUUID(), excerpt, text: excerpt, approved: false
    }))
  }
}


export function blockTitle(text:string){
  const first=text.trim().split(/\r?\n/,1)[0].replace(/\\$/, '').trim();
  return first.length>100 ? first.slice(0,97).trimEnd()+'…' : first;
}
