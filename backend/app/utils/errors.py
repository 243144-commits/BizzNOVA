"""Common error helpers and custom exceptions."""


class BizzNovaError(Exception):
    """Base exception for application errors."""
    status_code = 500
    message = "Internal error"

    def __init__(self, message: str | None = None, status_code: int | None = None):
        super().__init__(message or self.message)
        if status_code:
            self.status_code = status_code


class NotFoundError(BizzNovaError):
    status_code = 404
    message = "Resource not found"


class ForbiddenError(BizzNovaError):
    status_code = 403
    message = "Forbidden"


class ValidationError(BizzNovaError):
    status_code = 422
    message = "Validation error"
