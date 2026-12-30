import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HttpsProxyAgent } from 'https-proxy-agent';
import { createBot } from './bot.js';
import { Store } from './store.js';

// Standalone: copy .env.example to .env, put BOT_TOKEN from @BotFather
// and your OWNER_ID, then `npm start`. No proxy needed.
// (On Muse's server, run_dnd.py injects a Secure Vault surrogate and
// sets TELEGRAM_PROXY explicitly; that path keeps working unchanged.)
const token = process.env.BOT_TOKEN;
if (!token) {
  console.error('❌ BOT_TOKEN تنظیم نشده.');
  console.error('از @BotFather توکن بگیر، فایل .env.example رو به .env کپی کن و توکن رو توش بذار.');
  process.exit(1);
}
const ownerId = Number(process.env.OWNER_ID) || null;
const here = path.dirname(fileURLToPath(import.meta.url));
const dataFile = process.env.DATA_FILE || path.join(here, '..', 'data', 'state.json');

const proxy = process.env.TELEGRAM_PROXY || null;
const agent = proxy ? new HttpsProxyAgent(proxy) : undefined;

const store = new Store(dataFile);
const bot = createBot({ token, ownerId, store, agent });

bot.launch({ allowedUpdates: ['message', 'callback_query', 'poll_answer', 'poll'] })
  .then(() => console.log('🎲 D&D bot is running. برای توقف Ctrl+C بزن.'))
  .catch((err) => {
    console.error('❌ ربات وصل نشد:', err?.message || err);
    console.error('توکن رو چک کن و مطمئن شو اینترنت وصله و همین توکن جای دیگه‌ای در حال اجرا نیست.');
    process.exit(1);
  });
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
