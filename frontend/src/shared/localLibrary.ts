import { prepare, type Material, type Block } from './library'

const key = 'sreda.library.v1'

function validBlock(b: Block) {
  return b && typeof b.id === 'string' && typeof b.excerpt === 'string'
    && typeof b.text === 'string' && typeof b.approved === 'boolean'
}

export function list(): Material[] {
  const data = JSON.parse(localStorage.getItem(key) ?? '[]')
  if (!Array.isArray(data) || !data.every(m => m && typeof m.id === 'string'
    && typeof m.title === 'string' && typeof m.source === 'string'
    && Array.isArray(m.blocks) && m.blocks.every(validBlock))) throw Error('Ошибка чтения библиотеки.')
  return data
}

function save(items: Material[]) {
  localStorage.setItem(key, JSON.stringify(items))
  return items
}

export function add(title: string, source: string) {
  return save([prepare(title, source), ...list()])
}

export function revise(previous: Block, text: string, approved: boolean) {
  const items = list()
  const block = items.flatMap(m => m.blocks).find(b => b.id === previous.id)
  if (!block || block.approved || previous.text !== block.text) throw Error('Блок изменился. Обновите страницу.')
  if (!text.trim()) throw Error('Введите текст блока.')
  Object.assign(block, {text, approved})
  return save(items)
}
