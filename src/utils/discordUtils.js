const {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    EmbedBuilder,
    StringSelectMenuBuilder,
    StringSelectMenuOptionBuilder,
} = require('discord.js');
const {
    BUTTON_IDS,
    COLORS,
    MAX_EMBED_DESCRIPTION_LENGTH,
    MAX_PLAYER_EMBEDS,
    MAX_PLAYERS_PER_EMBED,
    MAX_RECENT_SERVERS,
    SELECT_MENU_IDS,
} = require('./constants');
const { formatDateTime, formatDuration } = require('./timeUtils');

function escapeMarkdown(value) {
    return String(value).replace(/([`*_~|\\])/g, '\\$1');
}

function truncate(value, maxLength) {
    if (value.length <= maxLength) {
        return value;
    }

    return `${value.slice(0, maxLength - 3)}...`;
}

function buildServerEmbed(serverInfo, serverIdFallback = null) {
    const attributes = serverInfo?.attributes;

    if (!attributes) {
        return new EmbedBuilder()
            .setTitle('📡 Server Activity')
            .setColor(COLORS.ERROR)
            .setDescription(`❌ Could not retrieve data for server ${serverIdFallback ? `\`${serverIdFallback}\`` : 'with the selected ID'}.`);
    }

    const serverName = attributes.name || `Server ${serverInfo.id}`;
    const isOnline = attributes.status === 'online';
    const map = attributes.details?.map || 'Unknown';
    const playersCount = attributes.players ?? 0;
    const maxPlayers = attributes.maxPlayers ?? '?';
    const ipPort = attributes.ip && attributes.port ? `${attributes.ip}:${attributes.port}` : 'Unknown';
    const lastUpdate = attributes.updatedAt ? formatDateTime(attributes.updatedAt) : 'No data';

    const lines = [
        `**${escapeMarkdown(serverName)}**`,
        `${isOnline ? '🟢' : '🔴'} Status: **${isOnline ? 'Online' : 'Offline'}**`,
        `🌐 Address: **${escapeMarkdown(ipPort)}**`,
        `🗺️ Map: **${escapeMarkdown(map)}**`,
        `👥 Players: **${playersCount}/${maxPlayers}**`,
        '',
        `🕒 Last Update: ${lastUpdate}`,
    ];

    return new EmbedBuilder()
        .setTitle('📡 Server Activity')
        .setColor(isOnline ? COLORS.ONLINE : COLORS.OFFLINE)
        .setDescription(lines.join('\n'));
}

function buildPlayerListEmbeds(players = [], serverName = 'Server', serverId = null) {
    if (!players.length) {
        const emptyEmbed = new EmbedBuilder()
            .setTitle(`👥 Players Online: ${serverName}`)
            .setColor(COLORS.INFO)
            .setDescription('😴 No active players or data is unavailable.')
            .setTimestamp();

        if (serverId) {
            emptyEmbed.setFooter({ text: `Server ID: ${serverId}` });
        }

        return [emptyEmbed];
    }

    const embeds = [];
    let cursor = 0;

    while (cursor < players.length && embeds.length < MAX_PLAYER_EMBEDS) {
        const lines = [];

        while (cursor < players.length && lines.length < MAX_PLAYERS_PER_EMBED) {
            const player = players[cursor];
            const name = truncate(escapeMarkdown(player.name || 'Nameless Player'), 30);
            const playTime = formatDuration(player.startTime);
            const line = `\`${playTime}\` - ${name}`;

            const nextDescription = [...lines, line].join('\n');
            if (nextDescription.length > MAX_EMBED_DESCRIPTION_LENGTH) {
                break;
            }

            lines.push(line);
            cursor += 1;
        }

        embeds.push(
            new EmbedBuilder()
                .setColor(COLORS.PLAYER_LIST)
                .setDescription(lines.join('\n'))
        );
    }

    if (cursor < players.length && embeds.length) {
        const hiddenCount = players.length - cursor;
        const lastEmbed = embeds[embeds.length - 1];
        const suffix = `\n*...and ${hiddenCount} more players*`;
        const existing = lastEmbed.data.description || '';

        lastEmbed.setDescription(truncate(existing + suffix, MAX_EMBED_DESCRIPTION_LENGTH));
    }

    embeds.forEach((embed, index) => {
        if (index === 0) {
            embed.setTitle(`👥 Players Online: ${serverName} (${players.length})`);
        }

        const footerText = `Page ${index + 1}/${embeds.length}${serverId ? ` | ID: ${serverId}` : ''}`;
        embed.setFooter({ text: footerText });
        embed.setTimestamp();
    });

    return embeds;
}

function createPlayerPaginationRow(serverId, ownerUserId, currentPage, totalPages) {
    const previousPage = Math.max(0, currentPage - 1);
    const nextPage = Math.min(totalPages - 1, currentPage + 1);

    const previousButton = new ButtonBuilder()
        .setCustomId(`${BUTTON_IDS.PLAYER_PAGINATION_PREFIX}:${serverId}:${previousPage}:${ownerUserId}`)
        .setLabel('⬅️ Back')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(currentPage <= 0);

    const pageIndicator = new ButtonBuilder()
        .setCustomId(`${BUTTON_IDS.PLAYER_PAGINATION_PREFIX}:noop:${currentPage}:${ownerUserId}`)
        .setLabel(`Page ${currentPage + 1}/${totalPages}`)
        .setStyle(ButtonStyle.Primary)
        .setDisabled(true);

    const nextButton = new ButtonBuilder()
        .setCustomId(`${BUTTON_IDS.PLAYER_PAGINATION_PREFIX}:${serverId}:${nextPage}:${ownerUserId}`)
        .setLabel('Next ➡️')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(currentPage >= totalPages - 1);

    return new ActionRowBuilder().addComponents(previousButton, pageIndicator, nextButton);
}

function createServerSelectionMenu(recentServers) {
    const menu = new StringSelectMenuBuilder()
        .setCustomId(SELECT_MENU_IDS.SERVER_SELECT)
        .setPlaceholder('🎮 Select a recently used server');

    const options = [...recentServers.values()]
        .sort((left, right) => right.lastUsed - left.lastUsed)
        .slice(0, MAX_RECENT_SERVERS)
        .map(server => new StringSelectMenuOptionBuilder()
            .setLabel(truncate(server.name || `Server ${server.id}`, 100))
            .setDescription(truncate(`${server.ip || '?'}:${server.port || '?'}`, 100))
            .setValue(server.id));

    if (options.length === 0) {
        options.push(
            new StringSelectMenuOptionBuilder()
                .setLabel('🧭 No recent servers')
                .setDescription('Run /server <battlemetrics_id> to add one')
                .setValue(SELECT_MENU_IDS.NO_SERVERS_PLACEHOLDER_VALUE)
        );
    }

    options.push(
        new StringSelectMenuOptionBuilder()
            .setLabel('👥 Show Players Online')
            .setDescription('Open the current server player list')
            .setValue(SELECT_MENU_IDS.SHOW_PLAYERS_OPTION_VALUE)
    );

    options.push(
        new StringSelectMenuOptionBuilder()
            .setLabel('♻️ Reset Monitoring')
            .setDescription('Clear selected server for this channel (Admin only)')
            .setValue(SELECT_MENU_IDS.RESET_OPTION_VALUE)
    );

    menu.addOptions(options);

    return new ActionRowBuilder().addComponents(menu);
}

function createInitialEmbed() {
    return new EmbedBuilder()
        .setTitle('📡 Server Activity')
        .setDescription('Use `/server [battlemetrics_id]` to start monitoring, or choose a recent server below.')
        .setColor(COLORS.INFO)
        .setFooter({ text: '🕘 Waiting for server selection' });
}

module.exports = {
    buildServerEmbed,
    buildPlayerListEmbeds,
    createInitialEmbed,
    createPlayerPaginationRow,
    createServerSelectionMenu,
};
