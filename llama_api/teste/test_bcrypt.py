import bcrypt
try:
    hashed = bcrypt.hashpw(b"123456", bcrypt.gensalt())
    print("Hash success:", hashed)
    check = bcrypt.checkpw(b"123456", hashed)
    print("Check success:", check)
except Exception as e:
    print("Error:", e)
