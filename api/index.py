from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
import edge_tts
import asyncio
import os
import uuid
import tempfile

app = Flask(__name__)
CORS(app)

@app.route('/api/generate', methods=['POST'])
def generate():
    data = request.json
    text = data.get('text')
    voice = data.get('voice', 'en-US-AriaNeural')
    rate = data.get('rate', '+0%')
    
    if not text:
        return jsonify({'error': 'No text provided'}), 400

    # 生成唯一的请求 ID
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

        # 生成 VTT 字幕
        with open(vtt_path, "w", encoding="utf-8") as file:
            file.write(submaker.generate_subs())

    try:
        asyncio.run(_generate())
        
        # 读取字幕内容
        with open(vtt_path, "r", encoding="utf-8") as f:
            vtt_content = f.read()

        # 返回音频下载链接和字幕内容
        # 注意：在 Vercel 等无状态环境中，文件存储是临时的
        # 这里我们需要返回音频的 base64 或者提供一个下载路由
        # 为了简单起见，我们直接返回字幕内容，音频则通过另一个路由获取
        
        return jsonify({
            'audio_url': f'/api/audio/{request_id}',
            'subtitles': vtt_content,
            'request_id': request_id
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/audio/<request_id>', methods=['GET'])
def get_audio(request_id):
    temp_dir = tempfile.gettempdir()
    audio_path = os.path.join(temp_dir, f"{request_id}.mp3")
    
    if os.path.exists(audio_path):
        return send_file(audio_path, mimetype='audio/mpeg')
    else:
        return jsonify({'error': 'Audio not found'}), 404

if __name__ == '__main__':
    app.run(port=5000, debug=True)
