from sqlalchemy import create_engine, text
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
import os
import logging

# Configuração de Logs
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# URLs de conexão
# Se a variável de ambiente DATABASE_URL estiver definida, usa ela.
# Senão, usa o padrão Postgres.
DEFAULT_PG_URL = "postgresql://llama_ia:123456@localhost/llama_ia"

def get_engine():
    # Se o usuário definiu explicitamente, tentamos usar
    env_url = os.getenv("DATABASE_URL")
    if env_url:
        return create_engine(env_url)

    # Usa Postgres padrão
    print(f"Conectando ao PostgreSQL ({DEFAULT_PG_URL})...")
    return create_engine(DEFAULT_PG_URL)

engine = get_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
