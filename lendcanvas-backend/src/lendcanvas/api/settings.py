from pathlib import Path
from typing import Literal, Self

from pydantic import AliasChoices, Field, SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_prefix="LENDCANVAS_", env_file=(".env", ".env.local"), extra="ignore"
    )

    environment: Literal["development", "test", "production"] = "development"
    enable_demo: bool = True
    web_origin: str = "http://localhost:5173"
    demo_name_db: Path = Path(".local/site-names.sqlite3")
    gemini_api_key: SecretStr | None = Field(
        default=None, validation_alias=AliasChoices("GEMINI_API_KEY", "GOOGLE_API_KEY")
    )
    gemini_model: str = "gemini-3.1-flash-lite"
    gemini_timeout_seconds: int = Field(default=20, ge=1, le=30)

    @model_validator(mode="after")
    def prevent_production_demo(self) -> Self:
        if self.environment == "production" and self.enable_demo:
            raise ValueError("Demo routes must be disabled in production")
        return self
