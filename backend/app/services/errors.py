class DomainError(Exception):
    """A rule violation that is safe to show to the caller."""

    def __init__(self, code: str, message: str):
        super().__init__(message)
        self.code, self.message = code, message

    def to_dict(self) -> dict:
        return {"error": self.code, "message": self.message}
