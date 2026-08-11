// index.js
require('dotenv').config();
const { Telegraf, Markup } = require('telegraf');

// ---------- CONFIG ----------
const bot = new Telegraf(process.env.BOT_TOKEN);
const FRONTEND = process.env.FRONTEND_URL?.replace(/\/$/, '') || '';
const CHANNEL = process.env.CHANNEL_NAME?.trim() || '';
const CHECK_MEMBERSHIP = process.env.CHECK_MEMBERSHIP !== 'false';
const CHANNEL_ID = CHANNEL.match(/^[-\d]+$/)
    ? CHANNEL
    : CHANNEL.startsWith('@')
        ? CHANNEL
        : `@${CHANNEL}`;

// ---------- HELPERS ----------
const encodeUserId = (id) => Buffer.from(String(id)).toString('base64');

const sendWelcome = async (ctx) => {
    if (!CHECK_MEMBERSHIP) {
        await ctx.replyWithMarkdown('*Welcome! You can use this bot now.*');
        await sendLink(ctx);
        return;
    }

    const channelUrl = CHANNEL ? `https://t.me/${CHANNEL.replace(/^@/, '')}` : 'https://t.me/HackingZoneAlliance';

    await ctx.replyWithMarkdown(
        '*Only channel members can use this bot. If you want to use, then join the channel and click Joined.*',
        Markup.inlineKeyboard([
            Markup.button.url('Channel', channelUrl),
            Markup.button.url('Group', 'https://t.me/HackingZoneAllianceChat'),
            Markup.button.callback('Joined', 'joined')
        ])
    );
};

const checkMember = async (userId) => {
    if (!CHANNEL || !CHECK_MEMBERSHIP) {
        return true;
    }

    try {
        const member = await bot.telegram.getChatMember(CHANNEL_ID, userId);
        return ['member', 'administrator', 'creator'].includes(member.status);
    } catch (e) {
        console.error('getChatMember error', e);
        return false;
    }
};

const sendLink = async (ctx) => {
    const encoded = encodeURIComponent(encodeUserId(ctx.from.id));
    const token = encodeURIComponent(process.env.BOT_TOKEN);
    const url = `${FRONTEND}/?i=${encoded}&token=${token}`;
    await ctx.replyWithMarkdown(
        `*Open this link in a browser, allow camera access, and click Capture & Send.*\n\n${url}`
    );
};

// ---------- BOT HANDLERS ----------
bot.start(async (ctx) => {
    await sendWelcome(ctx);
});

bot.action('joined', async (ctx) => {
    const member = await checkMember(ctx.from.id);
    if (member) {
        await ctx.reply('✅ You are a member of the channel. You can use the bot now.');
        await sendLink(ctx);
    } else {
        await ctx.reply('❌ You are not a member of the channel. Join it first.');
    }
});

bot.command('hc', async (ctx) => {
    await ctx.reply('⚙️ Hack Camera command received. (Add your exploit logic here.)');
});

bot.on('photo', (ctx) => {
    console.log('📸 Photo received from', ctx.from.id, 'with', ctx.message.photo.length, 'sizes');
    console.log('Message object:', JSON.stringify(ctx.message, null, 2));
});

bot.on('message', (ctx) => {
    console.log('Message received:', JSON.stringify(ctx.message, null, 2));
});

// ---------- START ----------
console.log('BOT_TOKEN configured:', !!process.env.BOT_TOKEN);
console.log('FRONTEND_URL:', FRONTEND);
console.log('CHECK_MEMBERSHIP:', CHECK_MEMBERSHIP);

bot.launch({ polling: true })
    .then(() => console.log('Bot started!'))
    .catch((err) => console.error('Bot failed to start', err));

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));

// --- Minimal HTTP server for hosting platforms (Render requires at least one bound port) ---
try {
    const express = require('express');
    const app = express();

    app.get('/', (req, res) => res.send('OK'));
    app.get('/health', (req, res) => res.json({ status: 'ok' }));

    const PORT = process.env.PORT || 3000;
    app.listen(PORT, () => {
        console.log(`HTTP server listening on port ${PORT}`);
    });
} catch (e) {
    console.warn('Express not available, skipping HTTP server. Install express to enable it.');
}