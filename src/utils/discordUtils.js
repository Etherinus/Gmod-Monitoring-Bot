const { EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder, StringSelectMenuOptionBuilder } = require('discord.js');
const { MAX_PLAYER_EMBEDS, MAX_PLAYERS_PER_EMBED, MAX_EMBED_DESCRIPTION_LENGTH, COLORS, SELECT_MENU_IDS } = require('./constants');
const { formatDateTime, formatDuration } = require('./timeUtils');

function buildServerEmbed(serverInfo, serverIdFallback = null) {
    const attributes = serverInfo?.attributes;

    if (!attributes) {
        return new EmbedBuilder()
            .setTitle("Server Activity")
            .setColor(COLORS.ERROR)
            .setDescription(`Could not retrieve data for the server ${serverIdFallback ? `\`${serverIdFallback}\`` : 'with the specified ID'}. The ID might be incorrect or the server is unavailable.`);
    }

    const serverName = attributes.name || `Server ${serverInfo.id}`;
    const isOnline = attributes.status === 'online';
    const ipPort = attributes.ip && attributes.port ? `**${attributes.ip}:${attributes.port}**` : 'IP:Port not found';
    const map = attributes.details?.map || 'Unknown';
    const playersCount = attributes.players ?? 0;
    const maxPlayers = attributes.maxPlayers ?? '?';
    const playersText = `🗺️ Map: __${map}__\n👥 Players: ${playersCount} / ${maxPlayers}`;
    const lastUpdate = attributes.updatedAt ? formatDateTime(attributes.updatedAt) : "No data";

    const description = `**${serverName}**\n`
        + `${isOnline ? '🟢' : '🔴'} Status: **${isOnline ? 'Online' : 'Offline'}**\n`
        + `🔗 Address: ${ipPort}\n`
        + `${playersText}\n\n`
        + `🕒 Last Update: ${lastUpdate}`;

    return new EmbedBuilder()
        .setTitle("Server Activity")
        .setColor(isOnline ? COLORS.ONLINE : COLORS.OFFLINE)
        .setDescription(description)
}


function buildPlayerListEmbeds(playersList = [], serverName = 'Server', serverId = null) {
    const embeds = [];
    if (!playersList?.length) {
        const embed = new EmbedBuilder()
            .setTitle(`👥 Players Online: ${serverName}`)
            .setColor(COLORS.INFO)
            .setDescription("There are no players on the server or the list is unavailable.")
            .setTimestamp();
        if (serverId) embed.setFooter({ text: `Server ID: ${serverId}` });
        return [embed];
    }

    const totalPlayers = playersList.length;
    let playersProcessed = 0;
    let currentDescription = "";
    let currentPagePlayerCount = 0;

    while (playersProcessed < totalPlayers && embeds.length < MAX_PLAYER_EMBEDS) {
        const player = playersList[playersProcessed];
        const safeName = (player.name || 'Nameless Player').replace(/([`*_~|\\])/g, '\\$1');
        const cleanName = safeName.length > 30 ? safeName.substring(0, 27) + '...' : safeName;
        const playerLine = `\`${formatDuration(player.startTime)}\` - ${cleanName}\n`;

        if (currentDescription.length + playerLine.length > MAX_EMBED_DESCRIPTION_LENGTH || currentPagePlayerCount >= MAX_PLAYERS_PER_EMBED) {
            if (currentDescription) {
                embeds.push(new EmbedBuilder().setColor(COLORS.PLAYER_LIST).setDescription(currentDescription.trim()));
            }
            if (embeds.length < MAX_PLAYER_EMBEDS) {
                currentDescription = playerLine;
                currentPagePlayerCount = 1;
                playersProcessed++;
            } else {
                break;
            }
        } else {
            currentDescription += playerLine;
            currentPagePlayerCount++;
            playersProcessed++;
        }
    }

    if (currentDescription && embeds.length < MAX_PLAYER_EMBEDS) {
        embeds.push(new EmbedBuilder().setColor(COLORS.PLAYER_LIST).setDescription(currentDescription.trim()));
    }

    if (playersProcessed < totalPlayers && embeds.length > 0) {
        const lastEmbed = embeds[embeds.length - 1];
        const remaining = totalPlayers - playersProcessed;
        const remainingText = `\n*...and ${remaining} more ${getPlural(remaining, 'player', 'players', 'players')}*`;
        let currentDesc = lastEmbed.data.description || '';

        if (currentDesc.length + remainingText.length <= MAX_EMBED_DESCRIPTION_LENGTH) {
            currentDesc += remainingText;
        } else {
            currentDesc = currentDesc.substring(0, MAX_EMBED_DESCRIPTION_LENGTH - remainingText.length - 5) + '...\n' + remainingText;
        }
         lastEmbed.setDescription(currentDesc);
    }


    const totalPages = embeds.length;
    embeds.forEach((embed, index) => {
        if (index === 0) {
            embed.setTitle(`👥 Players Online: ${serverName} (${totalPlayers})`);
        }
        const footerText = `Page ${index + 1}/${totalPages}${serverId ? ` | ID: ${serverId}` : ''}`;
        embed.setFooter({ text: footerText });
        embed.setTimestamp();
    });

    return embeds;
}


function createServerSelectionMenu(recentServersMap) {
    const selectMenu = new StringSelectMenuBuilder()
        .setCustomId(SELECT_MENU_IDS.SERVER_SELECT)
        .setPlaceholder('Select a server from recently used...');

    const sortedServers = [...recentServersMap.values()].sort((a, b) => b.lastUsed - a.lastUsed);

    if (sortedServers.length > 0) {
        sortedServers.forEach(server => {
            const label = (server.name || `Server ${server.id}`).substring(0, 100);
            const description = `${server.ip || '?'}:${server.port || '?'}`.substring(0, 100);
            selectMenu.addOptions(
                new StringSelectMenuOptionBuilder()
                    .setLabel(label)
                    .setDescription(description)
                    .setValue(server.id)
                    .setEmoji('🎮')
            );
        });
         selectMenu.setDisabled(false);
    } else {
        selectMenu.addOptions(
            new StringSelectMenuOptionBuilder()
                .setLabel("No recent servers")
                .setValue(SELECT_MENU_IDS.NO_SERVERS_PLACEHOLDER_VALUE)
                .setDescription("Use /server [Server ID] to add one")
                .setEmoji("⚠️")
        ).setDisabled(true);
    }

    selectMenu.addOptions(
        new StringSelectMenuOptionBuilder()
            .setLabel('Refresh Menu / Reset Monitoring')
            .setDescription('Show current menu or remove monitoring (Admin only)')
            .setValue(SELECT_MENU_IDS.RESET_OPTION_VALUE)
            .setEmoji('🔄')
    );

    return new ActionRowBuilder().addComponents(selectMenu);
}

function createInitialEmbed() {
    return new EmbedBuilder()
        .setTitle("Server Activity")
        .setDescription("Use the `/server [Server ID]` command to start monitoring, or select a server from the list below.")
        .setColor(COLORS.INFO)
        .setFooter({ text: 'Bot is ready!' });
}

function getPlural(number, one, few, many) {
    if (number === 1) {
        return one;
    }

    return few;
}


module.exports = {
    buildServerEmbed,
    buildPlayerListEmbeds,
    createServerSelectionMenu,
    createInitialEmbed,
};