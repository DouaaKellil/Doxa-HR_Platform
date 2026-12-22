
from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    database_url: str = Field(min_length=1)
    environment: str = "development"

    # Security: this key signs JWT access tokens.
    secret_key: str = Field(min_length=32)

    @field_validator("secret_key")
    @classmethod
    def validate_secret_key(cls, value: str) -> str:
        normalized = value.strip().lower()

        forbidden_values = {
            "your-secret-key",
            "replace-me",
            "change-me",
            "secret",
            "development-secret",
            "changethis",
        }

        if normalized in forbidden_values:
            raise ValueError("SECRET_KEY must not be a placeholder value.")

        if len(value.strip()) < 32:
            raise ValueError("SECRET_KEY must contain at least 32 characters.")

        if len(set(value.strip())) < 12:
            raise ValueError("SECRET_KEY must contain sufficient character variety.")

        return value.strip()

    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 30

    # Guardian rules (deterministic: no AI involved)
    max_failed_login_attempts: int = 5
    lockout_minutes: int = 15


settings = Settings()
