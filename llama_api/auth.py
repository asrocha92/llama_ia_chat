from datetime import datetime, timedelta
from jose import jwt
import bcrypt

SECRET_KEY = "SUPER_SECRET_KEY_123"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60

# Usuário fake (exemplo)
# Gerando hash para "123456"
hashed_password = bcrypt.hashpw(b"123456", bcrypt.gensalt()).decode('utf-8')

FAKE_USER = {
    "username": "admin",
    "password": hashed_password
}

print(FAKE_USER)

def authenticate_user(username: str, password: str):
    if username != FAKE_USER["username"]:
        return False
    if not bcrypt.checkpw(password.encode('utf-8'), FAKE_USER["password"].encode('utf-8')):
        return False
    return {"username": username}

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
