# Llama Local API

Este é o backend do projeto, construído com **FastAPI**, responsável por servir modelos de linguagem locais (LLMs) utilizando a biblioteca `llama-cpp-python`. O projeto inclui autenticação via JWT, gerenciamento de conversas com histórico no banco de dados (Postgress) e streaming de respostas.

## 📋 Pré-requisitos

- Python 3.10 ou superior
- Pip (gerenciador de pacotes do Python)
- Compilador C++ (Necessário para instalação do `llama-cpp-python` em alguns sistemas, ex: Visual Studio Build Tools no Windows)

## 🚀 Instalação

1. **Clone o repositório ou navegue até a pasta do backend:**

2. **Crie um ambiente virtual (Recomendado):**
   ```bash
   python -m venv venv
   ```

3. **Ative o ambiente virtual:**
   - **Windows:**
     ```bash
     venv\Scripts\activate
     ```
   - **Linux/Mac:**
     ```bash
     source venv/bin/activate
     ```

4. **Instale as dependências:**
   ```bash
   pip install -r requirements.txt
   ```

## 🧠 Configuração do Modelo (Modelos Llama/Mistral)

Para que a API funcione, você precisa baixar o arquivo do modelo GGUF e colocá-lo na pasta correta.

O modelo configurado por padrão neste projeto é o **Mistral 7B Instruct v0.3 (Quantizado Q4_K_M)**.

### Passo a passo para baixar o modelo:

1. **Crie a pasta `models` na raiz do projeto (se não existir):**
   ```bash
   mkdir models
   ```

2. **Baixe o modelo:**
   Acesse o link abaixo no Hugging Face:
   👉 **[https://huggingface.co/jfer1015/Mistral-7B-Instruct-v0.3-Q4_K_M-GGUF](https://huggingface.co/jfer1015/Mistral-7B-Instruct-v0.3-Q4_K_M-GGUF)**

   Clique na aba **"Files and versions"** e baixe o arquivo:
   - `mistral-7b-instruct-v0.3-q4_k_m.gguf`

3. **Mova o arquivo baixado:**
   Coloque o arquivo `mistral-7b-instruct-v0.3-q4_k_m.gguf` dentro da pasta `models/` que você criou.

   **Estrutura final esperada:**
   ```
   llama_api/
   ├── models/
   │   └── mistral-7b-instruct-v0.3-q4_k_m.gguf
   ├── main.py
   ├── requirements.txt
   └── ...
   ```

> **Nota:** Se quiser usar outro modelo, baixe o arquivo `.gguf` desejado, coloque na pasta `models` e atualize a linha `model_path` no arquivo `main.py`.

## ▶️ Executando a API

Com o ambiente virtual ativado e o modelo na pasta correta, execute:

```bash
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Ou utilize o script de inicialização (Windows):
```bash
start-api.bat
```

A API estará disponível em: `http://localhost:8000`

## 📚 Documentação da API

O FastAPI gera documentação automática. Após iniciar a aplicação, acesse:

- **Swagger UI:** `http://localhost:8000/docs`
- **ReDoc:** `http://localhost:8000/redoc`

## 🛠️ Principais Endpoints

- **POST /login**: Autenticação (retorna token JWT).
- **POST /chat/stream**: Envia prompt para o modelo e recebe resposta em streaming.
- **GET /conversations**: Lista conversas do usuário.
- **GET /conversations/{id}**: Detalhes de uma conversa.

## 📝 Notas sobre Contexto

O modelo está configurado para uma janela de contexto (`n_ctx`) de **4096 tokens**. O backend gerencia automaticamente o histórico da conversa, removendo mensagens antigas caso o limite seja atingido, garantindo que a geração não falhe por estouro de memória.
