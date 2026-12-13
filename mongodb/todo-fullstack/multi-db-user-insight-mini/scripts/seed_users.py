#!/usr/bin/env python3
import os
import requests

BASE_URL = os.getenv("USER_SERVICE_URL", "http://localhost:8000")

USERS = [
    {"name": "Alice", "email": "alice@example.com"},
    {"name": "Bob", "email": "bob@example.com"},
    {"name": "Carol", "email": "carol@example.com"},
]

def main():
    for u in USERS:
        r = requests.post(f"{BASE_URL}/users", json=u)
        if r.status_code in (200, 201):
            print("created", r.json())
        elif r.status_code == 409:
            print("exists", u["email"]) 
        else:
            print("error", r.status_code, r.text)

if __name__ == "__main__":
    main()
