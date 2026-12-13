#!/usr/bin/env python3
import os
import random
import requests

ACTIVITY_URL = os.getenv("ACTIVITY_SERVICE_URL", "http://localhost:8001")
USERS = [1, 2, 3]
ACTIONS = ["click", "view", "purchase"]


def main():
    for _ in range(50):
        payload = {
            "user_id": random.choice(USERS),
            "action": random.choice(ACTIONS),
            "metadata": {"source": "seed"},
        }
        r = requests.post(f"{ACTIVITY_URL}/activities", json=payload)
        if r.status_code in (200, 201):
            print("activity", r.json()["id"]) 
        else:
            print("error", r.status_code, r.text)

if __name__ == "__main__":
    main()
