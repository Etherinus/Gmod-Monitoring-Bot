require('dotenv').config();

const { DEFAULT_UPDATE_INTERVAL_MS } = require('../utils/constants');

function parseBoolean(value, defaultValue = false) {
    if (value === undefined) {
        return defaultValue;
    }

    return ['1', 'true', 'yes', 'on'].includes(String(value).toLowerCase());
}

function parsePositiveInteger(value, defaultValue) {
    const parsed = Number.parseInt(value, 10);
    if (Number.isNaN(parsed) || parsed <= 0) {
        return defaultValue;
    }

    return parsed;
}

function getTokenFromEnv() {
    return process.env.DISCORD_TOKEN || process.env.TOKEN || null;
}

function loadConfig() {
    const token = getTokenFromEnv();

    if (!token || !process.env.CLIENT_ID) {
        throw new Error('Missing required env vars: DISCORD_TOKEN (or TOKEN) and CLIENT_ID.');
    }

    return Object.freeze({
        token,
        clientId: process.env.CLIENT_ID,
        guildId: process.env.GUILD_ID || null,
        autoRegisterCommands: parseBoolean(process.env.AUTO_REGISTER_COMMANDS, false),
        updateIntervalMs: parsePositiveInteger(process.env.UPDATE_INTERVAL_MS, DEFAULT_UPDATE_INTERVAL_MS),
    });
}

module.exports = {
    loadConfig,
};
