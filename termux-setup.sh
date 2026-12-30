#!/usr/bin/env bash
# راه‌اندازی ربات D&D روی Termux (اندروید) — از صفر تا اجرای ربات.
# استفاده:  bash termux-setup.sh
set -e

echo "🎲 راه‌اندازی ربات Dungeons & Dragons روی Termux"
echo "------------------------------------------------"

# ۱) نصب پیش‌نیازها: Node.js و Git
echo "📦 در حال به‌روزرسانی پکیج‌ها و نصب nodejs-lts و git…"
pkg update -y
pkg install -y nodejs-lts git

# ۲) پیدا کردن پوشه‌ی پروژه:
#    - اگه همین پوشه خود پروژه‌ست (package.json و src/index.js داره) از همین استفاده کن
#    - اگه پوشه‌ی dnd-bot کنارمون هست، واردش شو و آپدیتش کن (git pull)
#    - وگرنه آدرس ریپو رو بپرس و کلون کن؛ خالی گذاشتن یعنی «همین پوشه‌ی فعلی»
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_DIR="dnd-bot"

if [ -f "$SCRIPT_DIR/package.json" ] && [ -f "$SCRIPT_DIR/src/index.js" ]; then
  cd "$SCRIPT_DIR"
  echo "📁 پوشه‌ی پروژه: $SCRIPT_DIR"
  if [ -d .git ]; then
    echo "⬇️ در حال گرفتن آخرین نسخه (git pull)…"
    git pull || echo "⚠️ git pull نشد (شاید اینترنت یا تغییر محلی داری)؛ با همین نسخه ادامه می‌دیم."
  fi
elif [ -d "$REPO_DIR" ]; then
  cd "$REPO_DIR"
  echo "📁 پوشه‌ی پروژه پیدا شد: $(pwd)"
  if [ -d .git ]; then
    echo "⬇️ در حال گرفتن آخرین نسخه (git pull)…"
    git pull || echo "⚠️ git pull نشد (شاید اینترنت یا تغییر محلی داری)؛ با همین نسخه ادامه می‌دیم."
  fi
else
  echo ""
  echo "آدرس ریپوی گیت پروژه رو وارد کن تا کلونش کنم."
  echo "مثال: https://github.com/USERNAME/dnd-bot.git"
  echo "(اگه فایل‌های پروژه همین‌جا توی پوشه‌ی فعلی‌ان، خالی بذار و Enter بزن.)"
  read -r -p "آدرس ریپو (git clone URL): " CLONE_URL
  if [ -n "$CLONE_URL" ]; then
    git clone "$CLONE_URL" "$REPO_DIR"
    cd "$REPO_DIR"
  else
    echo "📁 از پوشه‌ی فعلی استفاده می‌کنیم: $(pwd)"
  fi
fi

# ۳) نصب وابستگی‌های Node (فقط وابستگی‌های اصلی، بدون dev)
echo "📦 در حال نصب وابستگی‌ها (npm install)…"
npm install --omit=dev

# ۴) ساخت فایل .env اگه وجود نداره
if [ -f .env ]; then
  echo "✅ فایل .env از قبل هست؛ دستش نمی‌زنیم."
else
  echo ""
  echo "🔑 حالا توکن ربات رو لازم داریم."
  echo "   توی تلگرام به @BotFather پیام بده، /newbot رو بزن،"
  echo "   اسم و یوزرنیم ربات رو انتخاب کن و توکنی که می‌ده رو اینجا پیست کن."
  read -r -s -p "BOT_TOKEN (هنگام تایپ/پیست دیده نمی‌شه): " BOT_TOKEN
  echo ""
  if [ -z "$BOT_TOKEN" ]; then
    echo "❌ توکن خالیه! بدون توکن ربات بالا نمیاد. دوباره اسکریپت رو اجرا کن."
    exit 1
  fi
  echo ""
  echo "🆔 آیدی عددی تلگرام خودت رو هم وارد کن (OWNER_ID)."
  echo "   برای پیدا کردنش به @userinfobot پیام بده؛ آیدی عددی‌ت رو می‌گه."
  echo "   (اختیاریه؛ می‌تونی خالی بذاری و Enter بزنی.)"
  read -r -p "OWNER_ID: " OWNER_ID

  {
    echo "# توکن ربات تلگرام — از @BotFather (دستور /newbot)"
    echo "BOT_TOKEN=$BOT_TOKEN"
    echo "# آیدی عددی صاحب ربات — از @userinfobot"
    echo "OWNER_ID=$OWNER_ID"
  } > .env
  chmod 600 .env
  echo "✅ فایل .env ساخته شد (فقط خودت می‌تونی بخونیش: chmod 600)."
  echo "⚠️ توکن رو با هیچ‌کس به اشتراک نذار!"
fi

# ۵) بیدار نگه داشتن گوشی تا اندروید Termux رو نکشه
if command -v termux-wake-lock >/dev/null 2>&1; then
  termux-wake-lock || true
  echo "🔋 Wake Lock فعال شد؛ گوشی Termux رو توی پس‌زمینه نمی‌کشه."
  echo "   (برای آزاد کردنش بعداً: termux-wake-unlock)"
fi

chmod +x start.sh termux-setup.sh 2>/dev/null || true

echo ""
echo "🚀 همه‌چیز آماده‌ست! ربات داره شروع می‌شه…"
echo "   برای توقف: Ctrl+C"
echo "   دفعه‌ی بعد فقط کافیه توی پوشه‌ی پروژه بزنی: ./start.sh"
echo ""

# ۶) اجرای ربات (با ری‌استارت خودکار)
exec ./start.sh
