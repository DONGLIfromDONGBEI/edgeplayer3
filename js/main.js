// 主入口文件
import { EdgeTTS } from './edge-tts.js';
import { SubtitleGenerator } from './subtitle.js';
import { Player } from './player.js';

// 初始化应用
class App {
    constructor() {
        this.edgeTTS = new EdgeTTS();
        this.subtitleGenerator = new SubtitleGenerator();
        this.player = new Player();
        
        this.textInput = document.getElementById('text-input');
        this.generateBtn = document.getElementById('generate-btn');
        this.clearBtn = document.getElementById('clear-btn');
        this.status = document.getElementById('status');
        this.playerSection = document.getElementById('player-section');
        this.subtitleSection = document.getElementById('subtitle-section');
        this.subtitleContainer = document.getElementById('subtitle-container');
        
        this.audioBlob = null;
        this.subtitles = [];
        this.currentSentenceIndex = -1;
        this.isLooping = false;
        
        this.initEventListeners();
    }
    
    initEventListeners() {
        this.generateBtn.addEventListener('click', () => this.generateAudio());
        this.clearBtn.addEventListener('click', () => this.clearAll());
        
        // 回车快捷键生成（Ctrl/Cmd + Enter）
        this.textInput.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                this.generateAudio();
            }
        });
    }
    
    async generateAudio() {
        const text = this.textInput.value.trim();
        
        if (!text) {
            this.showStatus('请输入英文文字', 'error');
            return;
        }
        
        this.generateBtn.disabled = true;
        this.generateBtn.innerHTML = '<span class="loading"></span> 生成中...';
        this.showStatus('正在生成音频和字幕，请稍候...', 'info');
        
        try {
            // 生成音频和字幕
            const result = await this.edgeTTS.generateAudio(text);
            this.audioBlob = result.blob;
            
            // 解析字幕 (传入 VTT 内容)
            this.subtitles = await this.subtitleGenerator.generateSubtitles(
                text, 
                result.duration, 
                result.subtitles
            );
            
            // 设置音频源
            const audioPlayer = document.getElementById('audio-player');
            audioPlayer.src = URL.createObjectURL(this.audioBlob);
            
            // 显示播放器和字幕
            this.playerSection.style.display = 'block';
            this.subtitleSection.style.display = 'block';
            
            // 渲染字幕
            this.renderSubtitles();
            
            // 初始化播放器
            this.player.init(audioPlayer, this.subtitles, {
                onSentenceChange: (index) => this.highlightSentence(index),
                onTimeUpdate: (currentTime) => this.updateSubtitleHighlight(currentTime),
                onLoopChange: (isLooping) => {
                    this.isLooping = isLooping;
                }
            });
            
            this.showStatus('音频和字幕生成成功！', 'success');
        } catch (error) {
            console.error('生成失败:', error);
            this.showStatus(`生成失败: ${error.message}`, 'error');
        } finally {
            this.generateBtn.disabled = false;
            this.generateBtn.innerHTML = '<span class="btn-icon">🎤</span> 生成音频';
        }
    }
    
    renderSubtitles() {
        this.subtitleContainer.innerHTML = '';
        
        this.subtitles.forEach((subtitle, index) => {
            const item = document.createElement('div');
            item.className = 'subtitle-item';
            item.dataset.index = index;
            item.innerHTML = `
                <div class="subtitle-text">${subtitle.text}</div>
                <div class="subtitle-time">${this.formatTime(subtitle.start)} - ${this.formatTime(subtitle.end)}</div>
            `;
            
            item.addEventListener('click', () => {
                this.player.playSentence(index);
                this.isLooping = false;
                document.getElementById('loop-sentence-btn').classList.remove('active');
            });
            
            this.subtitleContainer.appendChild(item);
        });
    }
    
    highlightSentence(index) {
        const items = this.subtitleContainer.querySelectorAll('.subtitle-item');
        items.forEach((item, i) => {
            item.classList.remove('active', 'looping');
            if (i === index) {
                item.classList.add('active');
                if (this.isLooping) {
                    item.classList.add('looping');
                }
                // 滚动到当前句子
                item.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        });
        this.currentSentenceIndex = index;
    }
    
    updateSubtitleHighlight(currentTime) {
        if (this.isLooping) return; // 循环播放时不更新高亮
        
        const currentIndex = this.subtitles.findIndex(
            sub => currentTime >= sub.start && currentTime <= sub.end
        );
        
        if (currentIndex !== -1 && currentIndex !== this.currentSentenceIndex) {
            this.highlightSentence(currentIndex);
        }
    }
    
    clearAll() {
        this.textInput.value = '';
        this.audioBlob = null;
        this.subtitles = [];
        this.currentSentenceIndex = -1;
        this.isLooping = false;
        this.playerSection.style.display = 'none';
        this.subtitleSection.style.display = 'none';
        this.status.className = 'status-message';
        this.status.textContent = '';
        
        const audioPlayer = document.getElementById('audio-player');
        audioPlayer.src = '';
        audioPlayer.pause();
    }
    
    showStatus(message, type) {
        this.status.textContent = message;
        this.status.className = `status-message ${type}`;
    }
    
    formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    new App();
});
