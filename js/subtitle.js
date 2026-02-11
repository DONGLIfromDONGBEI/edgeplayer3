// 字幕处理类
export class SubtitleGenerator {
    /**
     * 生成/解析字幕
     * @param {string} text - 原始文本（如果需要）
     * @param {number} totalDuration - 音频总时长
     * @param {string} vttContent - WebVTT 格式的字幕内容（如果有）
     * @returns {Promise<Array<{text: string, start: number, end: number}>>}
     */
    async generateSubtitles(text, totalDuration, vttContent = null) {
        if (vttContent) {
            return this.parseVTT(vttContent);
        }
        
        // 如果没有 VTT 内容，回退到简单的断句算法
        return this.simpleSplit(text, totalDuration);
    }
    
    /**
     * 解析 WebVTT 字幕内容
     */
    parseVTT(vttContent) {
        const subtitles = [];
        const lines = vttContent.trim().split('\n');
        
        let currentSub = null;
        
        // 跳过头部 WEBVTT
        let i = 0;
        if (lines[0].trim() === 'WEBVTT') {
            i = 1;
        }
        
        for (; i < lines.length; i++) {
            const line = lines[i].trim();
            
            if (!line) continue;
            
            // 检查是否是时间戳行 (00:00:00.000 --> 00:00:05.000)
            const timeMatch = line.match(/(\d{2}:\d{2}:\d{2}\.\d{3})\s-->\s(\d{2}:\d{2}:\d{2}\.\d{3})/);
            
            if (timeMatch) {
                if (currentSub) {
                    subtitles.push(currentSub);
                }
                
                currentSub = {
                    start: this.parseTime(timeMatch[1]),
                    end: this.parseTime(timeMatch[2]),
                    text: ''
                };
            } else if (currentSub) {
                // 字幕文本
                currentSub.text += (currentSub.text ? ' ' : '') + line;
            }
        }
        
        if (currentSub) {
            subtitles.push(currentSub);
        }
        
        // 合并过短的字幕片段（可选优化）
        return this.mergeShortSubtitles(subtitles);
    }
    
    /**
     * 将时间字符串转换为秒
     * 00:00:01.500 -> 1.5
     */
    parseTime(timeStr) {
        const parts = timeStr.split(':');
        const secondsParts = parts[2].split('.');
        
        const hours = parseInt(parts[0]);
        const minutes = parseInt(parts[1]);
        const seconds = parseInt(secondsParts[0]);
        const ms = parseInt(secondsParts[1]);
        
        return hours * 3600 + minutes * 60 + seconds + ms / 1000;
    }
    
    /**
     * 简单的断句算法（作为回退方案）
     */
    simpleSplit(text, totalDuration) {
        // ... 原有的简单断句逻辑 ...
        const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
        const subtitles = [];
        let currentTime = 0;
        const totalChars = text.length;
        
        sentences.forEach(sentence => {
            const duration = (sentence.length / totalChars) * totalDuration;
            subtitles.push({
                text: sentence.trim(),
                start: currentTime,
                end: currentTime + duration
            });
            currentTime += duration;
        });
        
        return subtitles;
    }
    
    /**
     * 合并过短的字幕
     * Edge TTS 生成的字幕有时是单词级别的，我们需要把它们合并成句子
     */
    mergeShortSubtitles(subtitles) {
        const result = [];
        let current = null;
        
        subtitles.forEach(sub => {
            if (!current) {
                current = { ...sub };
            } else {
                // 简单的合并逻辑：如果当前句子不以标点结束，就继续合并
                const lastChar = current.text.trim().slice(-1);
                if (!['.', '!', '?', '。', '！', '？'].includes(lastChar)) {
                    current.text += ' ' + sub.text;
                    current.end = sub.end;
                } else {
                    result.push(current);
                    current = { ...sub };
                }
            }
        });
        
        if (current) {
            result.push(current);
        }
        
        return result;
    }
}
