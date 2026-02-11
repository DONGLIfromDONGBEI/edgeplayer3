// 播放器控制类
export class Player {
    constructor() {
        this.audio = null;
        this.subtitles = [];
        this.currentSentenceIndex = -1;
        this.isLooping = false;
        this.loopStartTime = 0;
        this.loopEndTime = 0;
        this.callbacks = {};
    }
    
    /**
     * 初始化播放器
     */
    init(audioElement, subtitles, callbacks = {}) {
        this.audio = audioElement;
        this.subtitles = subtitles;
        this.callbacks = callbacks;
        
        // 绑定事件
        this.audio.addEventListener('timeupdate', () => {
            if (!this.isLooping && this.callbacks.onTimeUpdate) {
                this.callbacks.onTimeUpdate(this.audio.currentTime);
            }
        });
        
        this.audio.addEventListener('ended', () => {
            if (this.isLooping) {
                this.audio.currentTime = this.loopStartTime;
                this.audio.play();
            }
        });
        
        // 初始化控制按钮
        this.initControls();
    }
    
    /**
     * 初始化控制按钮
     */
    initControls() {
        const playPauseBtn = document.getElementById('play-pause-btn');
        const prevBtn = document.getElementById('prev-sentence-btn');
        const nextBtn = document.getElementById('next-sentence-btn');
        const loopBtn = document.getElementById('loop-sentence-btn');
        
        playPauseBtn.addEventListener('click', () => this.togglePlayPause());
        prevBtn.addEventListener('click', () => this.playPreviousSentence());
        nextBtn.addEventListener('click', () => this.playNextSentence());
        loopBtn.addEventListener('click', () => this.toggleLoop());
        
        // 更新播放/暂停按钮状态
        this.audio.addEventListener('play', () => {
            playPauseBtn.innerHTML = '<span>⏸️</span>';
        });
        
        this.audio.addEventListener('pause', () => {
            playPauseBtn.innerHTML = '<span>▶️</span>';
        });
    }
    
    /**
     * 播放/暂停切换
     */
    togglePlayPause() {
        if (this.audio.paused) {
            this.audio.play();
        } else {
            this.audio.pause();
        }
    }
    
    /**
     * 播放指定句子
     */
    playSentence(index) {
        if (index < 0 || index >= this.subtitles.length) return;
        
        const subtitle = this.subtitles[index];
        this.currentSentenceIndex = index;
        
        // 设置播放位置
        this.audio.currentTime = subtitle.start;
        
        // 播放
        this.audio.play();
        
        // 更新高亮
        if (this.callbacks.onSentenceChange) {
            this.callbacks.onSentenceChange(index);
        }
        
        // 监听播放到句子结束
        const checkEnd = () => {
            if (this.audio.currentTime >= subtitle.end && !this.isLooping) {
                this.audio.pause();
                this.audio.removeEventListener('timeupdate', checkEnd);
            }
        };
        
        this.audio.addEventListener('timeupdate', checkEnd);
    }
    
    /**
     * 播放上一句
     */
    playPreviousSentence() {
        if (this.currentSentenceIndex <= 0) {
            this.currentSentenceIndex = 0;
        } else {
            this.currentSentenceIndex--;
        }
        this.isLooping = false;
        document.getElementById('loop-sentence-btn').classList.remove('active');
        this.playSentence(this.currentSentenceIndex);
    }
    
    /**
     * 播放下一句
     */
    playNextSentence() {
        if (this.currentSentenceIndex >= this.subtitles.length - 1) {
            this.currentSentenceIndex = this.subtitles.length - 1;
        } else {
            this.currentSentenceIndex++;
        }
        this.isLooping = false;
        document.getElementById('loop-sentence-btn').classList.remove('active');
        this.playSentence(this.currentSentenceIndex);
    }
    
    /**
     * 切换循环播放
     */
    toggleLoop() {
        if (this.currentSentenceIndex < 0 || this.currentSentenceIndex >= this.subtitles.length) {
            // 如果没有当前句子，找到当前播放位置的句子
            this.currentSentenceIndex = this.findCurrentSentence();
        }
        
        if (this.currentSentenceIndex < 0) return;
        
        this.isLooping = !this.isLooping;
        const loopBtn = document.getElementById('loop-sentence-btn');
        
        if (this.isLooping) {
            const subtitle = this.subtitles[this.currentSentenceIndex];
            this.loopStartTime = subtitle.start;
            this.loopEndTime = subtitle.end;
            
            // 设置播放位置
            this.audio.currentTime = this.loopStartTime;
            
            // 播放
            this.audio.play();
            
            loopBtn.classList.add('active');
            
            // 监听循环
            const loopCheck = () => {
                if (this.audio.currentTime >= this.loopEndTime) {
                    this.audio.currentTime = this.loopStartTime;
                }
            };
            
            this.audio.addEventListener('timeupdate', loopCheck);
        } else {
            loopBtn.classList.remove('active');
        }
        
        // 通知循环状态变化
        if (this.callbacks.onLoopChange) {
            this.callbacks.onLoopChange(this.isLooping);
        }
        
        // 更新高亮
        if (this.callbacks.onSentenceChange) {
            this.callbacks.onSentenceChange(this.currentSentenceIndex);
        }
    }
    
    /**
     * 找到当前播放位置对应的句子
     */
    findCurrentSentence() {
        const currentTime = this.audio.currentTime;
        return this.subtitles.findIndex(
            sub => currentTime >= sub.start && currentTime <= sub.end
        );
    }
}
