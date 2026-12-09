from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request

from app.auth import get_user_id_by_token


class SessionMiddleware(BaseHTTPMiddleware):
    """Resolve the Redis session cookie once per request."""

    async def dispatch(self, request: Request, call_next):
        token = request.cookies.get("session_token")
        request.state.session_token = token
        request.state.user_id = None

        if token:
            try:
                request.state.user_id = await get_user_id_by_token(token)
            except Exception:
                request.state.user_id = None

        return await call_next(request)
