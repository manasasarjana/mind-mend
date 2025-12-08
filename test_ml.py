import requests
import json

# Test the trigger-report endpoint
url = "http://localhost:8000/trigger-report"
payload = {
    "user_id": "test_user",
    "journal_entries": ["Today I felt happy", "I enjoyed my walk in the park"]
}

response = requests.post(url, json=payload)
print("Trigger report response:", response.status_code, response.json())

# Test the send-bulk-emails endpoint
url = "http://localhost:8000/send-bulk-emails"
payload = {
    "emails": ["test@example.com"],
    "subject": "Test Subject",
    "body": "Test Body"
}

response = requests.post(url, json=payload)
print("Send bulk emails response:", response.status_code, response.json())