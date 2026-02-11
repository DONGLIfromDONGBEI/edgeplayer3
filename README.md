# EdgePlayer3 - 语言学习播放器

基于 Edge TTS 的英文语言学习播放器，支持文字转音频、自动生成字幕、按句子播放和循环功能。

## 功能特性

- ✅ 英文文字转音频（使用 Edge TTS）
- ✅ 自动生成带时间戳的字幕
- ✅ 智能断句（自然停顿）
- ✅ 按句子播放
- ✅ 单句循环播放
- ✅ 字幕高亮显示

## 快速开始

### 安装依赖

```bash
npm install
```

### 运行项目

```bash
npm run dev
```

浏览器会自动打开 `http://localhost:8080`

## 使用方法

1. 在文本框中输入英文文字
2. 点击"生成音频"按钮
3. 等待音频和字幕生成完成
4. 点击播放按钮开始播放
5. 点击字幕中的任意句子可以循环播放该句

## 技术栈

- HTML5
- CSS3
- JavaScript (ES6+)
- Edge TTS API
- Web Audio API

## 浏览器支持

- Chrome/Edge (推荐)
- Firefox
- Safari

## 许可证

MIT
