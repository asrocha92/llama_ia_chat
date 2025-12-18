import psycopg2
import os
import sys

# Tenta configurar encoding do console para UTF-8 no Windows
if sys.platform == "win32":
    try:
        os.system("chcp 65001")
    except:
        pass

def test_connection():
    # Tenta conectar com diferentes encodings de cliente
    db_url = os.getenv("DATABASE_URL", "postgresql://llama_ia:123456@localhost/llama_ia")
    print(f"Tentando conectar em: {db_url}")
    
    try:
        conn = psycopg2.connect(db_url)
        print("Conexão bem sucedida!")
        conn.close()
        return True
    except psycopg2.Error as e:
        print("\n--- ERRO NO POSTGRES ---")
        try:
            # Tenta decodificar a mensagem de erro original (bytes)
            if hasattr(e, 'pgerror') and e.pgerror:
                print(f"Detalhe: {e.pgerror}")
            else:
                print(f"Erro: {e}")
        except Exception as decode_err:
            print(f"Erro ao decodificar mensagem de erro do banco: {decode_err}")
            print(f"Erro original (repr): {repr(e)}")
        
        print("------------------------")
        print("Verifique se o usuário/senha no arquivo llama_api/database.py estão corretos.")
        return False
    except Exception as e:
        print(f"Erro geral: {e}")
        return False

if __name__ == "__main__":
    test_connection()
