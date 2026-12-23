"""Public-name rules and the repository boundary for the local demo registry."""

import re
import unicodedata
from dataclasses import dataclass
from typing import Protocol


class NameTaken(ValueError):
    def __init__(self):
        super().__init__("platform.siteName.taken")


class InvalidSession(ValueError):
    def __init__(self):
        super().__init__("platform.siteName.invalidSession")


@dataclass(frozen=True)
class PublicName:
    display_name: str
    slug: str


def normalize_name(name: str) -> PublicName:
    display = " ".join(unicodedata.normalize("NFKC", name).split())
    decomposed = unicodedata.normalize("NFKD", display)
    ascii_name = "".join(
        character for character in decomposed if not unicodedata.combining(character)
    )
    if not re.fullmatch(r"[A-Za-z0-9 .&'_\-]+", ascii_name):
        raise ValueError("platform.siteName.invalid")
    slug = re.sub(r"[^a-z0-9]+", "-", ascii_name.lower()).strip("-")
    if not 3 <= len(slug) <= 63 or len(display) > 120:
        raise ValueError("platform.siteName.invalid")
    return PublicName(display, slug)


class NameRepository(Protocol):
    def resume_session(self, token: str | None) -> str: ...
    def is_available(self, slug: str, token: str | None) -> bool: ...
    def claim(self, name: PublicName, token: str) -> None: ...
    def current_name(self, token: str | None) -> PublicName | None: ...
    def release(self, token: str) -> None: ...


class SiteNames:
    def __init__(self, repository: NameRepository, reserved_slugs: set[str]):
        self.repository = repository
        self.reserved_slugs = reserved_slugs

    def available(self, name: str, token: str | None) -> bool:
        public_name = normalize_name(name)
        return public_name.slug not in self.reserved_slugs and self.repository.is_available(
            public_name.slug, token
        )

    def reserve(self, name: str, token: str | None) -> PublicName:
        public_name = normalize_name(name)
        if not token:
            raise InvalidSession()
        if public_name.slug in self.reserved_slugs:
            raise NameTaken()
        self.repository.claim(public_name, token)
        return public_name

    def release(self, token: str | None) -> None:
        if not token:
            raise InvalidSession()
        self.repository.release(token)
