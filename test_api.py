import requests
import sys

url = 'http://localhost:5000/api/analyze'
files = {'video': open('public/video/analysis.mp4', 'rb')}

try:
    print("Sending request...")
    response = requests.post(url, files=files)
    print(f"Status Code: {response.status_code}")
    print("Response JSON:")
    print(response.json())
except Exception as e:
    print(f"Error: {e}")
