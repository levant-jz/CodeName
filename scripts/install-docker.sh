#!/bin/bash
# Docker Desktop 安装脚本（Mac Apple Silicon）
# 用法：先手动下载 Docker.dmg，然后运行此脚本

set -e

DMG="${1:-$HOME/Downloads/Docker.dmg}"

if [ ! -f "$DMG" ]; then
  echo "❌ 找不到 Docker.dmg"
  echo ""
  echo "请先完成以下步骤："
  echo "  1. 浏览器应已打开 https://www.docker.com/products/docker-desktop/"
  echo "  2. 点击 Download for Mac (Apple Silicon)"
  echo "  3. 等待下载完成（约 560MB，文件在「下载」文件夹）"
  echo "  4. 再运行："
  echo "     bash scripts/install-docker.sh"
  echo ""
  echo "或指定 dmg 路径："
  echo "     bash scripts/install-docker.sh ~/Downloads/Docker.dmg"
  exit 1
fi

echo "📦 挂载安装包..."
MOUNT=$(hdiutil attach "$DMG" -nobrowse | tail -1 | awk '{print $3}')

echo "📂 复制到应用程序..."
cp -R "$MOUNT/Docker.app" /Applications/

echo "⏏️  卸载 dmg..."
hdiutil detach "$MOUNT" -quiet

echo "🚀 启动 Docker Desktop（首次需同意协议并等待引擎就绪）..."
open -a Docker

echo ""
echo "✅ 安装完成！"
echo ""
echo "等待菜单栏出现 Docker 鲸鱼图标且显示 Running 后，在终端验证："
echo "  docker --version"
echo "  docker compose up --build"
echo ""
echo "若提示「无法验证开发者」，请到："
echo "  系统设置 → 隐私与安全性 → 仍要打开 Docker"
