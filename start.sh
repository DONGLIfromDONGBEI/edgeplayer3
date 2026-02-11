#!/bin/bash
echo "正在启动 EdgePlayer3 服务器..."
echo "服务器地址: http://localhost:8080"
echo "按 Ctrl+C 停止服务器"
echo ""
cd "$(dirname "$0")"
python3 -m http.server 8080
