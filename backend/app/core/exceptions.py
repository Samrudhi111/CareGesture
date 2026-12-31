"""One error shape for the whole API. Never echoes input, paths or tracebacks."""
import logging

from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException

log = logging.getLogger("caregesture.api")


class APIError(Exception):
    def __init__(self, status, code, message):
        super().__init__(message)
        self.status, self.code, self.message = status, code, message


def _reply(status, code, message, details=None):
    body = {"error": {"code": code, "message": message, "details": details or []}}
    return JSONResponse(body, status_code=status)


def register_handlers(app):
    @app.exception_handler(APIError)
    async def api_error(_, exc):
        return _reply(exc.status, exc.code, exc.message)

    @app.exception_handler(RequestValidationError)
    async def invalid(_, exc):
        details = [{"field": ".".join(map(str, e["loc"][1:])), "message": e["msg"]}
                   for e in exc.errors()[:10]]
        return _reply(422, "validation_error", "Request validation failed", details)

    @app.exception_handler(HTTPException)
    async def http_error(_, exc):
        return _reply(exc.status_code, "http_error", str(exc.detail))

    @app.exception_handler(Exception)
    async def unexpected(_, exc):
        log.error("Unhandled %s", type(exc).__name__)  # no message: may contain data
        return _reply(500, "internal_error", "Unexpected server error")
