"""Google AI Studio adapter. Secrets and raw provider bodies never enter responses/logs."""

import json
import logging
from importlib.resources import files

from google import genai
from google.genai import errors, types
from pydantic import ValidationError

from lendcanvas.api.settings import Settings
from lendcanvas.chat.intent.models import (
    ConversationTurn,
    IntentDecision,
    IntentProviderError,
)

logger = logging.getLogger(__name__)


class GeminiIntentInterpreter:
    def __init__(self, settings: Settings):
        self._key = (
            settings.gemini_api_key.get_secret_value().strip() if settings.gemini_api_key else ""
        )
        self.configured = bool(self._key)
        self.model = settings.gemini_model
        self.timeout_ms = settings.gemini_timeout_seconds * 1000

    def interpret(
        self, message: str, history: list[ConversationTurn], configuration: dict
    ) -> IntentDecision:
        if not self.configured:
            raise IntentProviderError("platform.chat.gemini.missingKey")
        # Send only setup context. Never send demo session tokens, contact details,
        # proofs, borrower answers, private notes, or the full configuration.
        context = {
            "website_name": configuration["branding"]["displayName"],
            "palette": configuration["branding"]["theme"]["palette"],
            "currency": configuration["products"][0]["currency"],
            "amount_range": configuration["products"][0]["amount"],
            "appointments_enabled": configuration["appointments"]["enabled"],
        }
        payload = json.dumps(
            {
                "current_configuration": context,
                "recent_conversation": [turn.model_dump() for turn in history],
                "latest_message": message,
            },
            ensure_ascii=False,
        )
        instructions = (
            files("lendcanvas.resources")
            .joinpath("prompts/configuration-intent.v1.txt")
            .read_text(encoding="utf-8")
        )
        try:
            with genai.Client(
                api_key=self._key,
                http_options=types.HttpOptions(
                    timeout=self.timeout_ms,
                    retry_options=types.HttpRetryOptions(attempts=1),
                ),
            ) as client:
                response = client.models.generate_content(
                    model=self.model,
                    contents=payload,
                    config=types.GenerateContentConfig(
                        system_instruction=instructions,
                        thinking_config=types.ThinkingConfig(
                            thinking_level=types.ThinkingLevel.LOW
                        ),
                        max_output_tokens=2048,
                        response_mime_type="application/json",
                        response_json_schema=IntentDecision.model_json_schema(),
                    ),
                )
            if not response.text:
                raise IntentProviderError("platform.chat.gemini.invalidResponse", 502)
            return IntentDecision.model_validate_json(response.text)
        except errors.APIError as error:
            logger.warning("Gemini request failed with provider status %s", error.code)
            # Do not expose Google's response body (which may contain request data).
            if error.code in (401, 403):
                raise IntentProviderError("platform.chat.gemini.authentication", 503) from None
            if error.code == 429:
                raise IntentProviderError("platform.chat.gemini.rateLimited", 429) from None
            if error.code == 404:
                raise IntentProviderError("platform.chat.gemini.modelUnavailable", 503) from None
            raise IntentProviderError("platform.chat.gemini.unavailable", 502) from None
        except ValidationError:
            raise IntentProviderError("platform.chat.gemini.invalidResponse", 502) from None
        except IntentProviderError:
            raise
        except Exception as error:
            logger.warning("Gemini request failed with exception type %s", type(error).__name__)
            raise IntentProviderError("platform.chat.gemini.unavailable", 502) from None
