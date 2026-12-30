#!/usr/bin/env bash
# اجرای ربات D&D با ری‌استارت خودکار.
# اگه ربات کرش کنه، بعد از ۳ ثانیه دوباره بالا میاد.
# برای توقف کامل: Ctrl+C
set -u

# برو به پوشه‌ی خود اسکریپت (هرجا که صدا زده شده باشه)
cd "$(dirname "$0")" || exit 1

if [ ! -f .env ]; then
  echo "❌ فایل .env پیدا نشد!"
  echo "   اول باید توکن ربات رو تنظیم کنی:"
  echo "   - روی Termux:  bash termux-setup.sh"
  echo "   - روی لینوکس/ویندوز: فایل .env.example رو کپی کن به .env و BOT_TOKEN رو توش بذار"
  echo "   توکن رو از @BotFather توی تلگرام می‌گیری (دستور /newbot)."
  exit 1
fi

child=""
stopping=0

cleanup() {
  stopping=1
  echo ""
  echo "🛑 در حال توقف ربات… خداحافظ، قهرمان! 🎲"
  if [ -n "$child" ]; then
    kill "$child" 2>/dev/null || true
  fi
  exit 0
}
trap cleanup INT TERM

echo "🎲 ربات D&D داره شروع می‌شه… (برای توقف: Ctrl+C)"

while [ "$stopping" -eq 0 ]; do
  npm start &
  child=$!
  wait "$child" || true
  child=""

  if [ "$stopping" -ne 0 ]; then
    break
  fi

  echo "⚠️ ربات متوقف شد. ۳ ثانیه دیگه دوباره شروع می‌شه… (برای توقف کامل: Ctrl+C)"
  sleep 3 &
  child=$!
  wait "$child" || true
  child=""
done
