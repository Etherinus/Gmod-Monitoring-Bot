require('dotenv').config();

const { Events, PermissionsBitField, Collection } = require('discord.js');
const { SELECT_MENU_IDS } = require('../utils/constants');
const { fetchServerData } = require('../services/BattleMetricsService');
const { addOrUpdateRecentServer, getMonitoredChannel, updateMonitoredServerId, getRecentServers } = require('../services/MonitoringStateService');
const { buildServerEmbed, buildPlayerListEmbeds, createServerSelectionMenu, createInitialEmbed } = require('../utils/discordUtils');

module.exports = {
    name: Events.InteractionCreate,
    async execute(interaction, client) {
        if (!interaction.inGuild()) return;

        if (interaction.isChatInputCommand()) {
            const command = client.commands.get(interaction.commandName);

            if (!command) {
                console.error(`[Interaction] Command ${interaction.commandName} not found.`);
                try {
                    await interaction.reply({ content: 'Could not find this command!', ephemeral: true });
                } catch (replyError) {
                     console.error(`[Interaction] Could not reply to unknown command:`, replyError);
                }
                return;
            }

            try {
                await command.execute(interaction, client);
            } catch (error) {
                console.error(`[Interaction] Error executing command ${interaction.commandName}:`, error);
                 if (interaction.replied || interaction.deferred) {
                    await interaction.followUp({ content: 'There was an error while executing this command!', ephemeral: true });
                } else {
                    await interaction.reply({ content: 'There was an error while executing this command!', ephemeral: true });
                }
            }
        }
        else if (interaction.isStringSelectMenu()) {
            if (interaction.customId !== SELECT_MENU_IDS.SERVER_SELECT) return;

            const selectedValue = interaction.values[0];
            const channelId = interaction.channelId;
            const messageId = interaction.message.id;
            const memberPermissions = interaction.member.permissions;

            const currentMonitor = getMonitoredChannel(channelId);
            if (!currentMonitor || currentMonitor.messageId !== messageId) {
                 try {
                     await interaction.reply({ content: 'This menu is no longer active or belongs to a different monitoring message.', ephemeral: true });
                 } catch (e) { console.error("Error replying to inactive menu:", e); }
                return;
            }

            if (selectedValue === SELECT_MENU_IDS.NO_SERVERS_PLACEHOLDER_VALUE) {
                try {
                     await interaction.deferUpdate();
                } catch (e) { console.error("Error deferUpdate on placeholder:", e); }
                return;
            }

            if (selectedValue === SELECT_MENU_IDS.RESET_OPTION_VALUE) {
                if (!memberPermissions.has(PermissionsBitField.Flags.Administrator)) {
                     try {
                         await interaction.reply({ content: 'You do not have administrator permissions to reset monitoring or update the menu.', ephemeral: true });
                     } catch (e) { console.error("Error replying to reset without permissions:", e); }
                    return;
                }

                 await interaction.deferUpdate();

                try {
                    updateMonitoredServerId(channelId, null);
                    const initialEmbed = createInitialEmbed();
                    const updatedMenu = createServerSelectionMenu(getRecentServers());
                    await interaction.editReply({ embeds: [initialEmbed], components: [updatedMenu] });
                     console.log(`[Interaction Menu] Monitoring reset for channel ${channelId} by administrator ${interaction.user.tag}.`);
                } catch (error) {
                    console.error(`[Interaction Menu] Error during menu reset/update:`, error);
                     try {
                         await interaction.followUp({ content: 'An error occurred while resetting monitoring.', ephemeral: true });
                     } catch (followUpError) { console.error("Failed to send followUp about reset error:", followUpError); }
                }
                return;
            }


            await interaction.deferUpdate();

            const serverIdToMonitor = selectedValue;
            let serverNameForFollowUp = `Server ${serverIdToMonitor}`;

            try {
                const data = await fetchServerData(serverIdToMonitor);
                let embedToSend;
                let playersListForFollowUp = [];

                if (data?.serverInfo) {
                    addOrUpdateRecentServer(data.serverInfo);
                    embedToSend = buildServerEmbed(data.serverInfo, serverIdToMonitor);
                    playersListForFollowUp = data.players;
                    serverNameForFollowUp = data.serverInfo.attributes.name || serverNameForFollowUp;
                    updateMonitoredServerId(channelId, serverIdToMonitor);
                } else {
                    embedToSend = buildServerEmbed(null, serverIdToMonitor);
                }

                const updatedMenu = createServerSelectionMenu(getRecentServers());
                await interaction.editReply({ embeds: [embedToSend], components: [updatedMenu] });

                if (data?.serverInfo && playersListForFollowUp) {
                    const playerEmbeds = buildPlayerListEmbeds(playersListForFollowUp, serverNameForFollowUp, serverIdToMonitor);
                     try {
                         await interaction.followUp({ embeds: playerEmbeds, ephemeral: true });
                     } catch (followUpError) {
                         console.error("[Interaction Menu] Error sending followUp with player list:", followUpError);
                     }
                } else if (!data?.serverInfo) {
                    try {
                         await interaction.followUp({ content: `Could not retrieve data for server with ID \`${serverIdToMonitor}\`. The ID might be incorrect or the server temporarily unavailable.`, ephemeral: true });
                     } catch (followUpError) { console.error("Failed to send followUp about data retrieval error:", followUpError); }
                }

            } catch (error) {
                console.error(`[Interaction Menu] Error processing server selection ${serverIdToMonitor}:`, error);
                try {
                     await interaction.followUp({ content: 'An error occurred while processing your selection.', ephemeral: true });
                 } catch (followUpError) { console.error("Failed to send followUp about general menu error:", followUpError); }
            }
        }
    },
};