@echo off
echo ===============================
echo Iniciando LLaMA Local API
echo ===============================

REM Ativa o ambiente virtual
call venv\Scripts\activate

REM Inicia a API
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload

pause
