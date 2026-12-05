from fastapi import HTTPException


def error(status: int, code: str, message: str, retryable: bool = False):
    return HTTPException(status, detail=dict(code=code, message=message, retryable=retryable))


def invalid_output():
    return error(502, "AI_INVALID_OUTPUT", "Ответ модели не прошёл проверку.")


def missing():
    return error(404, "AI_NOT_FOUND", "Объект не найден.")
