// Edge TTS 封装类 - 使用自定义后端 API
export class EdgeTTS {
    constructor() {
        // 开发环境使用本地 API，生产环境使用 Vercel API
        // 如果是在本地运行 python 后端，使用 localhost:5000
        // 如果是 Vercel 部署，使用相对路径 /api
        this.apiEndpoint = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' 
            ? 'http://localhost:5000/api/generate' 
            : '/api/generate';
    }
    
    /**
     * 生成音频和字幕
     * @param {string} text - 要转换的文字
     * @param {string} voice - 语音名称
     * @returns {Promise<{blob: Blob, duration: number, subtitles: string}>}
     */
    async generateAudio(text, voice = 'en-US-AriaNeural') {
        try {
            console.log('正在请求后端 API:', this.apiEndpoint);
            
            const response = await fetch(this.apiEndpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    text: text,
                    voice: voice,
                    rate: '+0%'
                })
            });
            
            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`API 请求失败: ${response.status} - ${errorText}`);
            }
            
            const data = await response.json();
            
            // 获取音频 URL
            let audioUrl = data.audio_url;
            if (!audioUrl.startsWith('http')) {
                // 如果是相对路径，拼接完整的 URL
                const baseUrl = this.apiEndpoint.substring(0, this.apiEndpoint.lastIndexOf('/api/'));
                audioUrl = `${baseUrl}${audioUrl}`;
            }
            
            console.log('获取到音频 URL:', audioUrl);
            console.log('获取到字幕内容:', data.subtitles.substring(0, 100) + '...');
            
            // 下载音频数据
            const audioResponse = await fetch(audioUrl);
            const audioBlob = await audioResponse.blob();
            
            // 计算音频时长
            const duration = await this.getAudioDuration(audioBlob);
            
            return {
                blob: audioBlob,
                duration: duration,
                subtitles: data.subtitles // 返回 WebVTT 字幕内容
            };
        } catch (error) {
            console.error('Edge TTS 生成失败:', error);
            throw error;
        }
    }
    
    /**
     * 获取音频时长
     */
    async getAudioDuration(audioBlob) {
        return new Promise((resolve, reject) => {
            const audio = new Audio();
            const url = URL.createObjectURL(audioBlob);
            
            audio.addEventListener('loadedmetadata', () => {
                const duration = audio.duration;
                resolve(duration);
            });
            
            audio.addEventListener('error', (e) => {
                console.error('获取时长失败', e);
                resolve(0); 
            });
            
            audio.src = url;
        });
    }
    
    /**
     * 获取可用的语音列表
     */
    async getVoices() {
        return [
            { ShortName: 'en-US-AriaNeural', Locale: 'en-US', LocalName: 'Aria (American)' },
            { ShortName: 'en-US-GuyNeural', Locale: 'en-US', LocalName: 'Guy (American)' },
            { ShortName: 'en-GB-SoniaNeural', Locale: 'en-GB', LocalName: 'Sonia (British)' },
            { ShortName: 'en-GB-RyanNeural', Locale: 'en-GB', LocalName: 'Ryan (British)' }
        ];
    }
}
