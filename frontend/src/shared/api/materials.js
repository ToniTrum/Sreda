import { prepare } from "../library";
import { insert } from "../localLibrary";
const formats = {
    txt: "text/plain",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
    mp4: "video/mp4",
    webm: "video/webm",
};
export const accept = Object.keys(formats)
    .map((x) => "." + x)
    .join(",");
export async function inspect(file) {
    const type = formats[file.name.split(".").pop().toLowerCase()];
    if (typeof type !== "string" || !file.size)
        throw Error("Выберите непустой файл поддерживаемого формата.");
    const max = type.startsWith("video")
        ? 100
        : type.startsWith("image")
            ? 10
            : 1;
    if (file.size > max * 1024 * 1024)
        throw Error("Максимальный размер · " + max + " МБ");
    const blob = new File([file], file.name, { type });
    if (type === "text/plain") {
        const text = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
        if (!text.trim() || text.includes("\0"))
            throw Error("Нужен текстовый файл UTF-8.");
        return { file: blob, text };
    }
    if (type.startsWith("image"))
        (await createImageBitmap(blob)).close();
    else
        await new Promise((resolve, reject) => {
            const video = document.createElement("video"), url = URL.createObjectURL(blob);
            function finish(ok) {
                clearTimeout(timer);
                video.onloadedmetadata = video.onerror = null;
                video.removeAttribute("src");
                video.load();
                URL.revokeObjectURL(url);
                ok ? resolve() : reject(Error("Видео не воспроизводится в браузере."));
            }
            const timer = setTimeout(() => finish(false), 15000);
            video.onloadedmetadata = () => finish(video.videoWidth > 0);
            video.onerror = () => finish(false);
            video.src = url;
        });
    return { file: blob, text: "" };
}
const cache = () => caches.open("sreda.materials.v1");
const path = (id) => "/local-materials/" + encodeURIComponent(id);
export async function readFile(id) {
    const response = await (await cache()).match(path(id));
    if (!response)
        throw Error("Файл недоступен");
    return response.blob();
}
export async function createMaterial(title, source, file) {
    const m = prepare(title, source.trim() ? source : (file?.name ?? ""));
    if (!file)
        return insert(m);
    m.file = { name: file.name, type: file.type };
    const store = await cache();
    await store.put(path(m.id), new Response(file));
    try {
        return insert(m);
    }
    catch (e) {
        await store.delete(path(m.id));
        throw e;
    }
}
import { replaceMaterial } from '../localLibrary';
async function cleanup(m) {
    if (!m.file)
        return '';
    try {
        await (await cache()).delete(path(m.file.storageId ?? m.id));
        return '';
    }
    catch {
        return 'Изменение сохранено. Не удалось очистить старое вложение из кеша.';
    }
}
export async function removeMaterial(m) {
    replaceMaterial(m);
    return cleanup(m);
}
export async function editMaterial(m, title, source, file) {
    if (!title.trim())
        throw Error('Укажите название.');
    const attachment = file === undefined ? m.file : file ? { name: file.name, type: file.type, storageId: crypto.randomUUID() } : undefined;
    const content = source.trim() ? source : attachment?.name ?? '';
    const blocks = content === m.source && file === undefined ? m.blocks : prepare(title, content).blocks;
    const next = { ...m, title: title.trim(), source: content, blocks, file: attachment };
    if (file)
        await (await cache()).put(path(attachment.storageId), new Response(file));
    try {
        replaceMaterial(m, next);
    }
    catch (e) {
        if (file)
            await cleanup(next);
        throw e;
    }
    return file === undefined ? '' : cleanup(m);
}
