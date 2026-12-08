export class ApiError extends Error {
    status;
    constructor(message, status) {
        super(message);
        this.status = status;
    }
}
export async function request(path, { json, form, ...options } = {}) {
    const headers = new Headers(options.headers);
    headers.set("Accept", "application/json");
    if (json !== undefined)
        headers.set("Content-Type", "application/json");
    const generatingBlocks = options.method === "POST" && /^\/?ai\/generate-blocks$/.test(path);
    const timeout = AbortSignal.timeout(generatingBlocks ? 180000 : form ? 300000 : /^\/?(ai\/|tasks\/[^/]+\/submit$)/.test(path) ? 60000 : 15000);
    const signal = options.signal
        ? AbortSignal.any([timeout, options.signal])
        : timeout;
    try {
        const response = await fetch((import.meta.env.VITE_API_BASE || "/api/v1").replace(/\/+$/, "") +
            "/" +
            path.replace(/^\/+/, ""), {
            ...options,
            headers,
            signal,
            body: json === undefined ? form : JSON.stringify(json),
        });
        if (response.status === 204)
            return undefined;
        const raw = await response.text();
        let data;
        try {
            data = JSON.parse(raw);
        }
        catch {
            if (response.ok)
                throw new ApiError("Сервер вернул некорректный JSON.", response.status);
        }
        if (!response.ok) {
            const detail = data?.detail;
            const reason = typeof detail === "string"
                ? detail
                : Array.isArray(detail)
                    ? detail
                        .map((x) => x?.msg)
                        .filter(Boolean)
                        .join(", ")
                    : "";
            throw new ApiError((response.status >= 500
                ? "Сервис недоступен или произошла ошибка сервера."
                : reason || "Запрос отклонён.") +
                " (HTTP " +
                response.status +
                ")", response.status);
        }
        return data;
    }
    catch (e) {
        if (options.signal?.aborted || e instanceof ApiError)
            throw e;
        throw new ApiError(timeout.aborted
            ? "Истекло время ожидания сервера."
            : "Не удалось подключиться к серверу.");
    }
}
