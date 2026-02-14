const { SlashCommandBuilder, PermissionsBitField, MessageFlags } = require('discord.js');
const { fetchServerData } = require('../services/BattleMetricsService');
const { addOrUpdateMonitoredMessage, addOrUpdateRecentServer, getMonitoredChannel, getRecentServers } = require('../services/MonitoringStateService');
const { buildServerEmbed, createInitialEmbed, createServerSelectionMenu } = require('../utils/discordUtils');
const { createLogger } = require('../utils/logger');

const logger = createLogger('ServerCommand');
const REQUIRED_BOT_PERMISSIONS = [
    PermissionsBitField.Flags.ViewChannel,
    PermissionsBitField.Flags.SendMessages,
    PermissionsBitField.Flags.EmbedLinks,
];

function hasRequiredPermissions(interaction) {
    return REQUIRED_BOT_PERMISSIONS.every(permission => interaction.appPermissions?.has(permission));
}

async function cleanupPreviousMonitorMessage(channel, channelId) {
    const existingMonitor = getMonitoredChannel(channelId);
    if (!existingMonitor?.messageId) {
        return;
    }

    const oldMessage = await channel.messages.fetch(existingMonitor.messageId).catch(() => null);
    if (oldMessage?.deletable) {
        await oldMessage.delete().catch(() => null);
    }
}

module.exports = {
    data: new SlashCommandBuilder()
        .setName('server')
        .setDescription('Start monitoring a BattleMetrics server in this channel.')
        .addStringOption(option => option
            .setName('battlemetrics_id')
            .setDescription('BattleMetrics server ID (admin only)')
            .setRequired(false)),

    async execute(interaction) {
        if (!interaction.inGuild() || !interaction.channel) {
            await interaction.reply({
                content: 'This command can only be used in a guild text channel.',
                flags: MessageFlags.Ephemeral,
            });
            return;
        }

        if (!hasRequiredPermissions(interaction)) {
            await interaction.reply({
                content: 'I need `View Channel`, `Send Messages`, and `Embed Links` permissions here.',
                flags: MessageFlags.Ephemeral,
            });
            return;
        }

        const serverIdInput = interaction.options.getString('battlemetrics_id');
        const isAdmin = interaction.memberPermissions?.has(PermissionsBitField.Flags.Administrator);

        if (serverIdInput && !isAdmin) {
            await interaction.reply({
                content: 'Only administrators can set a server ID directly.',
                flags: MessageFlags.Ephemeral,
            });
            return;
        }

        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        const channel = interaction.channel;
        const channelId = interaction.channelId;

        try {
            await cleanupPreviousMonitorMessage(channel, channelId);

            let serverIdToMonitor = null;
            let embed = createInitialEmbed();
            let responseMessage = 'Select a server from the menu below.';

            if (serverIdInput) {
                const serverData = await fetchServerData(serverIdInput);

                if (serverData?.serverInfo) {
                    addOrUpdateRecentServer(serverData.serverInfo);
                    serverIdToMonitor = serverIdInput;
                    embed = buildServerEmbed(serverData.serverInfo, serverIdInput);
                    responseMessage = `Monitoring is enabled for server \`${serverIdInput}\` in this channel.`;
                } else {
                    embed = buildServerEmbed(null, serverIdInput);
                    responseMessage = `Server \`${serverIdInput}\` was not found or is unavailable.`;
                }
            }

            const menu = createServerSelectionMenu(getRecentServers());
            const monitorMessage = await channel.send({
                embeds: [embed],
                components: [menu],
            });

            addOrUpdateMonitoredMessage(channelId, monitorMessage.id, serverIdToMonitor);

            await interaction.editReply({ content: responseMessage });
        } catch (error) {
            logger.error('Failed to execute /server command.', error);

            if (interaction.deferred || interaction.replied) {
                await interaction.editReply({
                    content: 'Failed to configure monitoring. Check bot permissions and try again.',
                }).catch(() => null);
            }
        }
    },
};
