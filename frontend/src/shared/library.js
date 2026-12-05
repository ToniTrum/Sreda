export function prepare(title, source) {
    if (!title.trim() || !source.trim())
        throw Error('Введите название и текст инструкции.');
    const paragraphs = source.replace(/\r\n?/g, '\n').trim().split(/\n\s*\n/);
    return {
        id: crypto.randomUUID(), title: title.trim(), source,
        blocks: paragraphs.map(excerpt => ({
            id: crypto.randomUUID(), excerpt, text: excerpt, approved: false
        }))
    };
}
export function blockTitle(text) {
    const first = text.trim().split(/\r?\n/, 1)[0].replace(/\\$/, '').trim();
    return first.length > 100 ? first.slice(0, 97).trimEnd() + '…' : first;
}
