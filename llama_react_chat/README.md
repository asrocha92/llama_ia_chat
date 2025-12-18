# LLaMA React Chat

Aplicação de Chat que interage com a LLaMA Local API.

## Pré-requisitos

1. **Node.js** (v18+)
2. **PostgreSQL** (para salvar histórico de conversas)
3. **LLaMA API** rodando na porta 8000

## Configuração

1. Instale as dependências:
   ```bash
   npm install
   ```

2. Configure o Banco de Dados:
   - Certifique-se que o PostgreSQL está rodando.
   - Crie um banco de dados chamado `llama_chat` (ou ajuste a URL de conexão no `llama_api/database.py`).
   - As tabelas serão criadas automaticamente quando a API iniciar.

3. Inicie a API (no diretório `llama_api`):

4. Inicie o Frontend:
   ```bash
   npm run dev
   ```

## Funcionalidades

- Interface estilo Chat conversação com LLaMA
- Tema Claro/Escuro
- Histórico de Conversas (salvo no Postgres)
- Streaming de respostas
- Login (admin/123456)
