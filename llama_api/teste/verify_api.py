import requests
import sys

BASE_URL = "http://127.0.0.1:8000"

def verify_login():
    print("Verifying login...")
    try:
        response = requests.post(
            f"{BASE_URL}/login",
            data={"username": "admin", "password": "123456"}
        )
        if response.status_code == 200:
            print("Login successful!")
            token = response.json().get("access_token")
            print(f"Token received: {token[:20]}...")
            return token
        else:
            print(f"Login failed: {response.status_code} - {response.text}")
            return None
    except Exception as e:
        print(f"Error connecting to API: {e}")
        return None

if __name__ == "__main__":
    token = verify_login()
    if token:
        print("API is working correctly.")
    else:
        sys.exit(1)
