import json
from fastapi import FastAPI, Depends, HTTPException, Request
from fastapi.security import OAuth2PasswordBearer
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from jose import jwt, JWTError
from llama_cpp import Llama
from pydantic import BaseModel
from auth import authenticate_user, create_access_token
import logging
import sys
from typing import List, Optional
from datetime import datetime
from sqlalchemy.orm import Session
from database import engine, SessionLocal, get_db
from models import Base, Conversation, Message

# Configuração de Logs
logging.basicConfig(
    level=logging.DEBUG,
    format="%(asctime)s [%(levelname)s] %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)]
)
logger = logging.getLogger(__name__)

# Criar tabelas no banco
Base.metadata.create_all(bind=engine)

SECRET_KEY = "SUPER_SECRET_KEY_123"
ALGORITHM = "HS256"
DEBUG_STREAM = False

app = FastAPI(title="LLaMA Local API")

# Configurar CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Em produção, restrinja para a URL do frontend
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Middleware para logar requisições
@app.middleware("http")
async def log_requests(request: Request, call_next):
    logger.debug(f"Request: {request.method} {request.url}")
    try:
        body = await request.body()
        if body:
            logger.debug(f"Body: {body.decode('utf-8')}")
    except Exception:
        pass
        
    response = await call_next(request)
    logger.debug(f"Response status: {response.status_code}")
    return response

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="login")

# Carregar Modelo
llm = Llama(
    model_path="models/mistral-7b-instruct-v0.3-q4_k_m.gguf",
    n_ctx=4096,
    n_threads=8,
    verbose=True
)

# ===== AUTH =====
def get_current_user(token: str = Depends(oauth2_scheme)):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except JWTError:
        raise HTTPException(status_code=401, detail="Token inválido")

class LoginRequest(BaseModel):
    username: str
    password: str

@app.post("/login")
def login(request: LoginRequest):
    user = authenticate_user(request.username, request.password)
    if not user:
        raise HTTPException(status_code=401, detail="Credenciais inválidas")

    token = create_access_token({"sub": user["username"]})
    return {"access_token": token, "token_type": "bearer"}

# ===== CONVERSATIONS =====
class ConversationCreate(BaseModel):
    title: str = "Nova Conversa"

class MessageSchema(BaseModel):
    id: int
    role: str
    content: str
    created_at: datetime 

    class Config:
        from_attributes = True

class ConversationSchema(BaseModel):
    id: int
    title: str
    created_at: datetime
    messages: List[MessageSchema] = []

    class Config:
        from_attributes = True

@app.get("/conversations", response_model=List[ConversationSchema])
def get_conversations(db: Session = Depends(get_db), user=Depends(get_current_user)):
    conversations = db.query(Conversation).order_by(Conversation.created_at.desc()).all()
    # Converter datetime para string se necessário, mas Pydantic cuida disso geralmente
    return conversations

@app.post("/conversations", response_model=ConversationSchema)
def create_conversation(conversation: ConversationCreate, db: Session = Depends(get_db), user=Depends(get_current_user)):
    db_conversation = Conversation(title=conversation.title)
    db.add(db_conversation)
    db.commit()
    db.refresh(db_conversation)
    return db_conversation

@app.get("/conversations/{conversation_id}", response_model=ConversationSchema)
def get_conversation(conversation_id: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    conversation = db.query(Conversation).filter(Conversation.id == conversation_id).first()
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversa não encontrada")
    return conversation

@app.delete("/conversations/{conversation_id}")
def delete_conversation(conversation_id: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    conversation = db.query(Conversation).filter(Conversation.id == conversation_id).first()
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversa não encontrada")
    db.delete(conversation)
    db.commit()
    return {"status": "success"}

import os

# Carregar System Prompt
SYSTEM_PROMPT = ""
try:
    with open("prompts/system.txt", "r", encoding="utf-8") as f:
        SYSTEM_PROMPT = f.read().strip()
except Exception as e:
    logger.warning(f"Não foi possível carregar prompts/system.txt: {e}")

# ===== STREAMING CHAT =====
class ChatRequest(BaseModel):
    prompt: str
    max_tokens: int = 256
    temperature: float = 0.2 #respostas diretas e previsíveis
    top_p: float = 0.8 #reduz criatividade excessiva
    repeat_penalty: float = 1.2 #evita enrolação e repetição
    presence_penalty: float = 0.6 #força objetividade
    frequency_penalty: float = 0.6 #impede divagações
    conversation_id: Optional[int] = None

@app.post("/chat/stream")
def chat_stream(
    request: ChatRequest,
    user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # 1. Carregar System Prompt
    system_prompt = "Você é um assistente útil."
    try:
        import os
        prompt_path = os.path.join("prompts", "system.txt")
        if os.path.exists(prompt_path):
            with open(prompt_path, "r", encoding="utf-8") as f:
                system_prompt = f.read().strip()
    except Exception as e:
        logger.error(f"Erro ao ler system prompt: {e}")

    # 2. Processar Histórico se houver conversation_id e Gerenciar Contexto
    formatted_history = ""
    
    # Calcular tokens base (System + Prompt Atual + Wrappers)
    # Formato aproximado: [SYSTEM]...[/SYSTEM]\n\n[HISTORY]\n...[/HISTORY]\n\n[USER]\n...\n[/USER]
    base_structure_text = f"[SYSTEM]\n{system_prompt}\n[/SYSTEM]\n\n[HISTORY]\n\n[/HISTORY]\n\n[USER]\n{request.prompt}\n[/USER]"
    base_tokens = len(llm.tokenize(base_structure_text.encode("utf-8")))
    
    # Espaço disponível para o histórico
    # n_ctx (4096) - max_tokens_resposta - base_tokens - margem
    context_limit = 4096
    safety_margin = 100
    available_tokens = context_limit - request.max_tokens - base_tokens - safety_margin
    
    logger.debug(f"Tokens base: {base_tokens}, Disponível para histórico: {available_tokens}")

    if request.conversation_id:
        # Verificar se conversa existe
        conv = db.query(Conversation).filter(Conversation.id == request.conversation_id).first()
        if not conv:
             pass
        else:
            # Buscar mensagens anteriores ordenadas (mais antigas primeiro)
            messages = db.query(Message).filter(Message.conversation_id == request.conversation_id).order_by(Message.id).all()
            
            # Processar de trás para frente para manter as mais recentes
            history_msgs_to_include = []
            current_history_tokens = 0
            
            # Reverter para pegar do mais recente para o mais antigo
            for msg in reversed(messages):
                role_label = "Usuário" if msg.role == "user" else "Assistente"
                content = msg.content or ""
                msg_text = f"{role_label}: {content}\n"
                
                msg_tokens = len(llm.tokenize(msg_text.encode("utf-8")))
                
                if current_history_tokens + msg_tokens <= available_tokens:
                    history_msgs_to_include.append(msg_text.strip())
                    current_history_tokens += msg_tokens
                else:
                    logger.info(f"Contexto cheio. Ignorando mensagem antiga ID {msg.id}")
                    break
            
            # Re-inverter para ordem cronológica correta
            formatted_history = "\n".join(reversed(history_msgs_to_include))

            # Salvar mensagem atual do usuário
            user_msg = Message(conversation_id=request.conversation_id, role="user", content=request.prompt)
            db.add(user_msg)
            db.commit()

    # 3. Montar Prompt Final no formato solicitado
    final_prompt = f"""[SYSTEM]
{system_prompt}
[/SYSTEM]

[HISTORY]
{formatted_history}
[/HISTORY]

[USER]
{request.prompt}
[/USER]"""
    
    logger.debug(f"Prompt enviado ao modelo:\n{final_prompt}")

    def generate():
        # Cria nova sessão para o generator pois a original pode ser fechada
        gen_db = SessionLocal()
        full_response = ""
        buffer = ""
        forbidden_tags = ["[ASSISTANT]", "[/ASSISTANT]"]
        
        try:
            stream = llm(
                final_prompt,
                max_tokens=request.max_tokens,
                temperature=request.temperature,
                top_p=request.top_p,
                repeat_penalty=request.repeat_penalty,
                stream=True,
                stop=["[USER]", "Usuário:", "[/ASSISTANT]"]
            )

            finish_reason = None

            for output in stream:
                token = output["choices"][0]["text"]
                finish_reason = output["choices"][0].get("finish_reason", None)
                
                if DEBUG_STREAM:
                    print(f"DEBUG TOKEN: {repr(token)}")
                
                buffer += token

                # 1. Remover tags completas do buffer
                for tag in forbidden_tags:
                    if tag in buffer:
                        buffer = buffer.replace(tag, "")
                
                # 2. Verificar se o buffer termina com uma tag parcial
                max_partial_len = 0
                for tag in forbidden_tags:
                    for i in range(1, len(tag)):
                        if buffer.endswith(tag[:i]):
                            max_partial_len = max(max_partial_len, i)
                
                # 3. Yield da parte segura
                if max_partial_len > 0:
                    to_yield = buffer[:-max_partial_len]
                    buffer = buffer[-max_partial_len:]
                else:
                    to_yield = buffer
                    buffer = ""
                
                if to_yield:
                    full_response += to_yield
                    yield json.dumps({"content": to_yield, "finish_reason": None}) + "\n"
            
            # Yield do restante do buffer
            if buffer:
                full_response += buffer
                yield json.dumps({"content": buffer, "finish_reason": None}) + "\n"
            
            # Enviar finish_reason final se disponível (geralmente "stop" ou "length")
            if finish_reason:
                 yield json.dumps({"content": "", "finish_reason": finish_reason}) + "\n"

            # Limpar full_response antes de salvar
            full_response_cleaned = full_response.strip()
            
            # Salvar resposta do assistente
            if request.conversation_id:
                asst_msg = Message(conversation_id=request.conversation_id, role="assistant", content=full_response_cleaned)
                gen_db.add(asst_msg)
                gen_db.commit()
                
        except Exception as e:
            logger.error(f"Erro no streaming: {e}")
            if request.conversation_id and full_response:
                try:
                    full_response_cleaned = full_response.strip()
                    if full_response_cleaned:
                        asst_msg = Message(conversation_id=request.conversation_id, role="assistant", content=full_response_cleaned)
                        gen_db.add(asst_msg)
                        gen_db.commit()
                except Exception as db_e:
                    logger.error(f"Erro ao salvar mensagem parcial: {db_e}")
        finally:
            gen_db.close()

    return StreamingResponse(generate(), media_type="application/x-ndjson")
