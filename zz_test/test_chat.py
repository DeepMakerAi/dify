"""
测试聊天 API - 验证导入的会话是否可以正常对话
"""

import requests
import json

# 配置
API_BASE_URL = "http://localhost:5001"
API_KEY = "app-ErO01YlmmqiiAAxfsGgdsyLJ"
CONVERSATION_ID = "c2d3e4f5-a6b7-4890-1234-567890abcdef"
USER = "user-wang-wu"

# 发送聊天消息
url = f"{API_BASE_URL}/v1/chat-messages"
headers = {
    "Authorization": f"Bearer {API_KEY}",
    "Content-Type": "application/json"
}

data = {
    "inputs": {},
    "query": "我们都聊了什么，细一点",
    "response_mode": "blocking",  # 使用 blocking 模式方便查看结果
    "conversation_id": CONVERSATION_ID,
    "user": USER
}

print("发送聊天请求...")
print(f"URL: {url}")
print(f"会话ID: {CONVERSATION_ID}")
print(f"用户: {USER}")
print(f"问题: {data['query']}")
print()

response = requests.post(url, headers=headers, json=data)

print(f"响应状态码: {response.status_code}")
print()

if response.status_code == 200:
    result = response.json()
    print("✅ 请求成功!")
    print()
    print("AI 回复:")
    print("-" * 50)
    print(result.get("answer", ""))
    print("-" * 50)
    print()
    print(f"消息ID: {result.get('message_id')}")
    print(f"会话ID: {result.get('conversation_id')}")
else:
    print("❌ 请求失败")
    print(response.text)
