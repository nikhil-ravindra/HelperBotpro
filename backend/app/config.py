from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_origin: str = "http://localhost:5173"
    public_base_url: str = "http://localhost:8000"

    llm_provider: str = "gemini"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"
    openai_base_url: str = "https://api.openai.com/v1"
    openai_api_key: str = ""
    openai_model: str = "gpt-4o-mini"

    sarvam_api_key: str = ""
    sarvam_tts_model: str = "bulbul:v3"
    sarvam_speaker: str = "priya"
    sarvam_stt_model: str = "saarika:v2.5"

    supabase_url: str = ""
    supabase_service_role_key: str = ""

    embedding_model: str = "paraphrase-multilingual-MiniLM-L12-v2"

    twilio_account_sid: str = ""
    twilio_auth_token: str = ""
    twilio_sms_from: str = ""
    twilio_whatsapp_from: str = ""
    vapid_public_key: str = ""
    vapid_private_key: str = ""
    vapid_subject: str = "mailto:team@example.com"


@lru_cache
def get_settings() -> Settings:
    return Settings()
