const { Client, GatewayIntentBits, Collection, Partials } = require('discord.js');
const fs = require('node:fs');
const path = require('node:path');
const config = require('./config');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
    ],
    partials: [Partials.Channel],
});

client.commands = new Collection();

const eventsPath = path.join(__dirname, 'events');
const eventFiles = fs.readdirSync(eventsPath).filter(file => file.endsWith('.js'));

for (const file of eventFiles) {
    const filePath = path.join(eventsPath, file);
    const event = require(filePath);
    if (event.once) {
        client.once(event.name, (...args) => event.execute(...args, client));
    } else {
        client.on(event.name, (...args) => event.execute(...args, client));
    }
    console.log(`[Event Loader] Event handler ${event.name} loaded.`);
}

console.log("Attempting to log in to Discord...");
client.login(config.token)
    .then(() => {
        console.log("Login to Discord successful.");
    })
    .catch(err => {
        console.error("Bot login error:", err);
        process.exit(1);
});

process.on('unhandledRejection', error => {
    console.error('Unhandled promise rejection:', error);
});

process.on('uncaughtException', error => {
    console.error('Uncaught exception:', error);
    process.exit(1);
});