"""Optional live smoke test. Never send patient records or print SDK exceptions."""

from google import genai

from backend.config import settings


def main():
    key = settings.GEMINI_API_KEY.get_secret_value()
    if not key:
        raise SystemExit("Set GEMINI_API_KEY in .env first.")
    with genai.Client(api_key=key) as client:
        for model in dict.fromkeys(
            [settings.GEMINI_MODEL, *settings.GEMINI_FALLBACK_MODELS]
        ):
            try:
                response = client.models.generate_content(
                    model=model, contents="Reply only OK"
                )
                print(model, "responded" if response.text else "empty response")
            except Exception as exc:  # noqa: BLE001 - isolate SDK failures by model
                print(model, type(exc).__name__)


if __name__ == "__main__":
    main()
