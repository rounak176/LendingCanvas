"""SQLite adapter for local demos only; production must use the shared Postgres DB."""

import hashlib
import secrets
import sqlite3
from contextlib import closing
from pathlib import Path

from lendcanvas.domains.site_names.service import InvalidSession, NameTaken, PublicName


def token_digest(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


class SQLiteNameRegistry:
    def __init__(self, path: Path):
        self.path = path

    def connect(self) -> sqlite3.Connection:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        connection = sqlite3.connect(self.path, timeout=10)
        connection.execute("PRAGMA foreign_keys = ON")
        connection.executescript("""
            CREATE TABLE IF NOT EXISTS demo_name_sessions (
                token_hash TEXT NOT NULL PRIMARY KEY
            );
            CREATE TABLE IF NOT EXISTS demo_site_names (
                slug TEXT NOT NULL PRIMARY KEY,
                display_name TEXT NOT NULL,
                owner_hash TEXT NOT NULL UNIQUE REFERENCES demo_name_sessions(token_hash)
            );
        """)
        return connection

    def resume_session(self, token: str | None) -> str:
        with closing(self.connect()) as connection:
            if (
                token
                and connection.execute(
                    "SELECT 1 FROM demo_name_sessions WHERE token_hash = ?", (token_digest(token),)
                ).fetchone()
            ):
                return token
            token = secrets.token_urlsafe(32)
            with connection:
                connection.execute(
                    "INSERT INTO demo_name_sessions(token_hash) VALUES (?)", (token_digest(token),)
                )
            return token

    def is_available(self, slug: str, token: str | None) -> bool:
        with closing(self.connect()) as connection:
            row = connection.execute(
                "SELECT owner_hash FROM demo_site_names WHERE slug = ?", (slug,)
            ).fetchone()
        return row is None or (token is not None and row[0] == token_digest(token))

    def claim(self, name: PublicName, token: str) -> None:
        owner = token_digest(token)
        try:
            with closing(self.connect()) as connection, connection:
                connection.execute("BEGIN IMMEDIATE")
                if not connection.execute(
                    "SELECT 1 FROM demo_name_sessions WHERE token_hash = ?", (owner,)
                ).fetchone():
                    raise InvalidSession()
                # One name per session. Updating it atomically releases the old name.
                # The slug PRIMARY KEY arbitrates competing customers/processes.
                connection.execute(
                    """
                    INSERT INTO demo_site_names(slug, display_name, owner_hash) VALUES (?, ?, ?)
                    ON CONFLICT(owner_hash) DO UPDATE
                    SET slug = excluded.slug, display_name = excluded.display_name
                """,
                    (name.slug, name.display_name, owner),
                )
        except sqlite3.IntegrityError as error:
            raise NameTaken() from error

    def current_name(self, token: str | None) -> PublicName | None:
        if not token:
            return None
        with closing(self.connect()) as connection:
            row = connection.execute(
                "SELECT display_name, slug FROM demo_site_names WHERE owner_hash = ?",
                (token_digest(token),),
            ).fetchone()
        return PublicName(*row) if row else None

    def release(self, token: str) -> None:
        owner = token_digest(token)
        with closing(self.connect()) as connection, connection:
            connection.execute("BEGIN IMMEDIATE")
            if not connection.execute(
                "SELECT 1 FROM demo_name_sessions WHERE token_hash = ?", (owner,)
            ).fetchone():
                raise InvalidSession()
            connection.execute("DELETE FROM demo_site_names WHERE owner_hash = ?", (owner,))
