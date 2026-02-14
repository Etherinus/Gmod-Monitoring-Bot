const { Events, MessageFlags, PermissionsBitField } = require('discord.js');
const { fetchServerData } = require('../services/BattleMetricsService');
const {
    addOrUpdateRecentServer,
    getMonitoredChannel,
    getRecentServers,
    updateMonitoredServerId,
} = require('../services/MonitoringStateService');
const {
    buildPlayerListEmbeds,
    buildServerEmbed,
    createInitialEmbed,
    createPlayerPaginationRow,
    createServerSelectionMenu,
} = require('../utils/discordUtils');
const { BUTTON_IDS, SELECT_MENU_IDS } = require('../utils/constants');
const { createLogger } = require('../utils/logger');

const logger = createLogger('InteractionCreate');
const SUPPORTED_SERVER_MENU_IDS = new Set([
    SELECT_MENU_IDS.SERVER_SELECT,
    'server_select',
]);

function clampPage(page, totalPages) {
    return Math.min(Math.max(page, 0), totalPages - 1);
}

function parsePlayersPaginationCustomId(customId) {
    const [prefix, serverId, pageRaw, ownerUserId] = String(customId).split(':');
    if (prefix !== BUTTON_IDS.PLAYER_PAGINATION_PREFIX || !serverId || !ownerUserId) {
        return null;
    }

    const page = Number.parseInt(pageRaw, 10);
    if (Number.isNaN(page) || page < 0) {
        return null;
    }

    return { ownerUserId, page, serverId };
}

async function replyEphemeral(interaction, content) {
    if (interaction.replied || interaction.deferred) {
        await interaction.followUp({ content, flags: MessageFlags.Ephemeral }).catch(() => null);
        return;
    }

    await interaction.reply({ content, flags: MessageFlags.Ephemeral }).catch(() => null);
}

async function sendPagedPlayerList(interaction, serverData, serverId, page = 0) {
    const serverName = serverData.serverInfo.attributes?.name || `Server ${serverId}`;
    const embeds = buildPlayerListEmbeds(serverData.players, serverName, serverId);
    const safePage = clampPage(page, embeds.length);

    const components = embeds.length > 1
        ? [createPlayerPaginationRow(serverId, interaction.user.id, safePage, embeds.length)]
        : [];

    await interaction.followUp({
        embeds: [embeds[safePage]],
        components,
        flags: MessageFlags.Ephemeral,
    }).catch(() => null);
}

async function handleChatInputCommand(interaction, client) {
    const command = client.commands.get(interaction.commandName);

    if (!command) {
        logger.warn('Unknown command invoked.', { commandName: interaction.commandName });
        await replyEphemeral(interaction, 'Unknown command.');
        return;
    }

    try {
        await command.execute(interaction, client);
    } catch (error) {
        logger.error('Command execution failed.', {
            commandName: interaction.commandName,
            error,
        });
        await replyEphemeral(interaction, 'Command failed to execute.');
    }
}

async function handlePlayerPaginationButton(interaction) {
    const payload = parsePlayersPaginationCustomId(interaction.customId);

    if (!payload) {
        await replyEphemeral(interaction, 'Pagination payload is invalid.');
        return;
    }

    if (payload.serverId === 'noop') {
        await interaction.deferUpdate().catch(() => null);
        return;
    }

    if (payload.ownerUserId !== interaction.user.id) {
        await replyEphemeral(interaction, 'This paginator belongs to a different user.');
        return;
    }

    await interaction.deferUpdate().catch(() => null);

    try {
        const serverData = await fetchServerData(payload.serverId);
        if (!serverData?.serverInfo) {
            await replyEphemeral(interaction, `Failed to load data for server \`${payload.serverId}\`.`);
            return;
        }

        const serverName = serverData.serverInfo.attributes?.name || `Server ${payload.serverId}`;
        const embeds = buildPlayerListEmbeds(serverData.players, serverName, payload.serverId);
        const safePage = clampPage(payload.page, embeds.length);

        const components = embeds.length > 1
            ? [createPlayerPaginationRow(payload.serverId, payload.ownerUserId, safePage, embeds.length)]
            : [];

        await interaction.editReply({
            embeds: [embeds[safePage]],
            components,
        });
    } catch (error) {
        logger.error('Failed to paginate player list.', { customId: interaction.customId, error });
        await replyEphemeral(interaction, 'Failed to change page.');
    }
}

async function handleServerMenuSelection(interaction) {
    const selectedValue = interaction.values[0];
    const channelId = interaction.channelId;
    const messageId = interaction.message.id;
    const monitorEntry = getMonitoredChannel(channelId);
    logger.info('Server menu selected.', { channelId, messageId, selectedValue });

    if (!monitorEntry || monitorEntry.messageId !== messageId) {
        await replyEphemeral(interaction, 'This menu is outdated. Run `/server` again.');
        return;
    }

    if (selectedValue === SELECT_MENU_IDS.NO_SERVERS_PLACEHOLDER_VALUE) {
        await interaction.deferUpdate().catch(() => null);
        return;
    }

    if (selectedValue === SELECT_MENU_IDS.SHOW_PLAYERS_OPTION_VALUE) {
        if (!monitorEntry.serverId) {
            await replyEphemeral(interaction, 'No server is currently selected for this channel.');
            return;
        }

        await interaction.deferUpdate().catch(() => null);
        try {
            const currentServerId = String(monitorEntry.serverId);
            const serverData = await fetchServerData(currentServerId);

            if (!serverData?.serverInfo) {
                await replyEphemeral(interaction, `Failed to load data for server \`${currentServerId}\`.`);
                return;
            }

            addOrUpdateRecentServer(serverData.serverInfo);
            await sendPagedPlayerList(interaction, serverData, currentServerId, 0);
        } catch (error) {
            logger.error('Failed to show player list for current monitor.', { channelId, error });
            await replyEphemeral(interaction, 'Failed to load player list for current server.');
        }
        return;
    }

    if (selectedValue === SELECT_MENU_IDS.RESET_OPTION_VALUE) {
        const isAdmin = interaction.memberPermissions?.has(PermissionsBitField.Flags.Administrator);
        if (!isAdmin) {
            await replyEphemeral(interaction, 'Only administrators can reset monitoring in this channel.');
            return;
        }

        await interaction.deferUpdate().catch(() => null);
        updateMonitoredServerId(channelId, null);

        await interaction.editReply({
            embeds: [createInitialEmbed()],
            components: [createServerSelectionMenu(getRecentServers())],
        }).catch(error => {
            logger.error('Failed to reset monitoring via menu.', error);
        });

        return;
    }

    await interaction.deferUpdate().catch(() => null);

    try {
        const serverData = await fetchServerData(selectedValue);
        const nextMenu = createServerSelectionMenu(getRecentServers());

        if (!serverData?.serverInfo) {
            await interaction.editReply({
                embeds: [buildServerEmbed(null, selectedValue)],
                components: [nextMenu],
            });
            await replyEphemeral(interaction, `Failed to load data for server \`${selectedValue}\`.`);
            return;
        }

        addOrUpdateRecentServer(serverData.serverInfo);
        updateMonitoredServerId(channelId, selectedValue);

        await interaction.editReply({
            embeds: [buildServerEmbed(serverData.serverInfo, selectedValue)],
            components: [createServerSelectionMenu(getRecentServers())],
        });

        await sendPagedPlayerList(interaction, serverData, selectedValue, 0);
    } catch (error) {
        logger.error('Failed to process server selection.', { selectedValue, error });
        await replyEphemeral(interaction, 'Failed to process selected server.');
    }
}

module.exports = {
    name: Events.InteractionCreate,
    async execute(interaction, client) {
        if (!interaction.inGuild()) {
            return;
        }

        if (interaction.isChatInputCommand()) {
            await handleChatInputCommand(interaction, client);
            return;
        }

        if (interaction.isButton() && interaction.customId.startsWith(`${BUTTON_IDS.PLAYER_PAGINATION_PREFIX}:`)) {
            await handlePlayerPaginationButton(interaction);
            return;
        }

        if (interaction.isStringSelectMenu() && SUPPORTED_SERVER_MENU_IDS.has(interaction.customId)) {
            await handleServerMenuSelection(interaction);
        }
    },
};