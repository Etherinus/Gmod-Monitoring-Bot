const { SlashCommandBuilder, PermissionsBitField } = require('discord.js');
const { fetchServerData } = require('../services/BattleMetricsService');
const { addOrUpdateRecentServer, addOrUpdateMonitoredMessage, deleteMonitoredMessage, getRecentServers } = require('../services/MonitoringStateService');
const { buildServerEmbed, createServerSelectionMenu, createInitialEmbed } = require('../utils/discordUtils');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('server')
        .setDescription('Start monitoring a server or show the selection menu.')
        .addStringOption(option =>
            option.setName('battlemetrics_id')
                .setDescription('BattleMetrics server ID (adds the server and starts monitoring - Admin Only)')
                .setRequired(false)),

    async execute(interaction, client) {
        const serverIdInput = interaction.options.getString('battlemetrics_id');
        const channelId = interaction.channelId;
        const channel = interaction.channel;

        if (!channel) {
            console.error(`[Command Server] Failed to get channel object ${channelId}`);
            return interaction.reply({ content: 'Failed to execute command: channel not found.', ephemeral: true });
        }

        if (!interaction.appPermissions?.has(PermissionsBitField.Flags.SendMessages) ||
            !interaction.appPermissions?.has(PermissionsBitField.Flags.EmbedLinks) ||
            !interaction.appPermissions?.has(PermissionsBitField.Flags.ManageMessages)) {
             return interaction.reply({ content: 'I need permissions to Send Messages, Embed Links, and Manage Messages in this channel for monitoring to work.', ephemeral: true });
        }

        if (serverIdInput) {
            if (!interaction.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
                return interaction.reply({
                    content: 'You need Administrator permissions to start monitoring a server using its ID. You can still use the command without an ID to select from recent servers.',
                    ephemeral: true
                });
            }
        }

        await interaction.deferReply({ ephemeral: true });

        try {
            let embedToSend;
            let serverIdToMonitor = serverIdInput;
            let replyMessage = 'Select a server from the menu or provide an ID.';

            if (serverIdInput) {
                const data = await fetchServerData(serverIdInput);
                if (data?.serverInfo) {
                    addOrUpdateRecentServer(data.serverInfo);
                    embedToSend = buildServerEmbed(data.serverInfo, serverIdInput);
                    replyMessage = `Monitoring for server \`${serverIdInput}\` (${data.serverInfo.attributes.name}) started in this channel by an Administrator.`;
                } else {
                    embedToSend = buildServerEmbed(null, serverIdInput);
                    replyMessage = `Could not find server with ID \`${serverIdInput}\`. Monitoring not started.`;
                    serverIdToMonitor = null;
                }
            } else {
                embedToSend = createInitialEmbed();
                serverIdToMonitor = null;
                replyMessage = 'Select a server from the menu.'
            }

            const selectMenuRow = createServerSelectionMenu(getRecentServers());
            const message = await channel.send({ embeds: [embedToSend], components: [selectMenuRow] });

            addOrUpdateMonitoredMessage(channelId, message.id, serverIdToMonitor);

            await interaction.editReply({ content: replyMessage });

            setTimeout(() => {
                interaction.deleteReply()
                    .catch(e => {
                        if (e.code !== 10062) {
                            console.error("[Command Server] Could not delete ephemeral reply after timeout:", e);
                        }
                    });
            }, 7000);

        } catch (error) {
            console.error('[Command Server] Error executing /server command:', error);
            await interaction.editReply({ content: 'An error occurred while executing the command.' }).catch(e => console.error("Failed to edit error reply:", e));
        }
    },
};