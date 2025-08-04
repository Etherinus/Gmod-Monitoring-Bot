require('dotenv').config();

const config = {
    token: process.env.DISCORD_TOKEN,
    clientId: process.env.CLIENT_ID,
    guildId: process.env.GUILD_ID,
};

if (!config.token || !config.clientId || !config.guildId) {
    console.error("Error: Environment variables (DISCORD_TOKEN, CLIENT_ID, GUILD_ID) not found in the .env file.");
    process.exit(1);
}

module.exports = config;