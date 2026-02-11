from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
import edge_tts
import asyncio
import os
import uuid
import tempfile

app = Flask(__name__)
# 允许所有跨域请求，方便调试
CORS(app, resources={r"/api/*": {"origins": "*"}})

@app.route('/api/generate', methods=['POST'])
def generate():
    data = request.json
    text = data.get('text')
    voice = data.get('voice', 'en-US-AriaNeural')
    rate = data.get('rate', '+0%')
    
    if not text:
        return jsonify({'error': 'No text provided'}), 400

    request_id = str(uuid.uuid4())
    temp_dir = tempfile.gettempdir()
    audio_path = os.path.join(temp_dir, f"{request_id}.mp3")
    vtt_path = os.path.join(temp_dir, f"{request_id}.vtt")

    async def _generate():
        communicate = edge_tts.Communicate(text, voice, rate=rate)
        submaker = edge_tts.SubMaker()
        
        with open(audio_path, "wb") as file:
            async for chunk in communicate.stream():
                if chunk["type"] == "audio":
                    file.write(chunk["data"])
                elif chunk["type"] == "WordBoundary":
                    submaker.feed(chunk)

        with open(vtt_path, "w", encoding="utf-8") as file:
            file.write(submaker.generate_subs())

    try:
        asyncio.run(_generate())
        
        # 读取字幕内容
        if os.path.exists(vtt_path):
            with open(vtt_path, "r", encoding="utf-8") as f:
                vtt_content = f.read()
        else:
            vtt_content = "WEBVTT\n\n"

        # Vercel Serverless Function 执行完毕后，临时文件可能会被清理
        # 但在本次请求周期内是存在的。
        # 更好的做法是上传到对象存储（如 AWS S3），但为了简化，
        # 我们这里直接返回音频的 Base64 或者通过 ID 立即获取
        
        # 方案修正：为了避免二次请求找不到文件（Serverless 无状态），
        # 我们最好直接把音频文件内容以 Base64 返回，或者流式返回。
        # 考虑到浏览器兼容性，我们直接返回 Base64 比较稳妥，虽然体积大30%。
        
        with open(audio_path, "rb") as audio_file:
            import base64
            audio_base64 = base64.b64encode(audio_file.read()).decode('utf-8')
            
        return jsonify({
            'audio_base64': audio_base64, # 直接返回 Base64 音频
            'subtitles': vtt_content,
            'request_id': request_id
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# 既然直接返回 Base64，就不需要 get_audio 路由了，避免无状态问题
@app.route('/', methods=['GET'])
def index():
    return "EdgePlayer3 API is running"

if __name__ == '__main__':
    app.run(port=5000, debug=True)
