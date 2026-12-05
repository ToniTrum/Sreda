export interface Block {
  id: string
  excerpt: string
  text: string
  approved: boolean
}
export interface Material {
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
