from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    WEBCAM_INDEX: int = 0  # Default to the first webcam
    WEBSOCKET_PORT: int = 8000
    DEBUG: bool = True
    
    class Config:
        env_file = '.env'
        env_file_encoding = 'utf-8'

settings = Settings()
