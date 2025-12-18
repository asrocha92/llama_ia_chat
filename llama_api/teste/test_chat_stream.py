import requests
import sys

BASE_URL = "http://127.0.0.1:8000"

def get_token():
    print("Authenticating...")
    try:
        # Note: Updated to use JSON body as per previous changes
        response = requests.post(
            f"{BASE_URL}/login",
            json={"username": "admin", "password": "123456"}
        )
        if response.status_code == 200:
            token = response.json().get("access_token")
            print("Authenticated successfully.")
            return token
        else:
            print(f"Authentication failed: {response.status_code} - {response.text}")
            sys.exit(1)
    except Exception as e:
        print(f"Error connecting to API: {e}")
        sys.exit(1)

def test_stream(token):
    print("\nTesting Streaming Chat...")
    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json"
    }
    
    payload = {
        "prompt": "Explique por que o céu é azul de forma resumida.",
        "max_tokens": 150,
        "temperature": 0.7
    }

    try:
        print(f"Sending prompt: {payload['prompt']}")
        print("-" * 50)
        print("Response stream: ", end="", flush=True)
        
        with requests.post(
            f"{BASE_URL}/chat/stream", 
            headers=headers, 
            json=payload, 
            stream=True
        ) as response:
            if response.status_code == 200:
                # Iterate over content as it arrives
                for chunk in response.iter_content(chunk_size=1024):
                    if chunk:
                        text = chunk.decode('utf-8')
                        print(text, end="", flush=True)
                print("\n" + "-" * 50)
                print("\nStream finished.")
            else:
                print(f"\nRequest failed: {response.status_code} - {response.text}")
    except Exception as e:
        print(f"\nError during streaming: {e}")

if __name__ == "__main__":
    token = get_token()
    test_stream(token)
