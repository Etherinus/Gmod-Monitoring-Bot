# GMod Monitoring Bot 🎮

![Node.js](https://img.shields.io/badge/Node.js-18.x-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Discord.js](https://img.shields.io/badge/Discord.js-v14-5865F2?style=for-the-badge&logo=discord&logoColor=white)
![BattleMetrics](https://img.shields.io/badge/BattleMetrics-API-FF9900?style=for-the-badge&logo=googleanalytics&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge&logo=open-source-initiative&logoColor=white)

> **A robust, lightweight, and modern Discord bot solution for monitoring Garry's Mod servers in real-time using the BattleMetrics API.**

---

## 👋 Introduction

Keeping a community informed shouldn't come at the cost of performance or complexity. This project is a specialized, efficient, and aesthetically pleasing monitoring tool designed specifically for Garry's Mod communities.

Built with scalability and maintainability in mind, this bot leverages **Node.js** and **Discord.js** to provide a seamless integration that feels native to your Discord server. By utilizing the **BattleMetrics API**, we ensure that your server status is always accurate, up-to-date, and presented beautifully.

Whether you run a large DarkRP server or a competitive TTT community, this bot is engineered to keep your players in the loop with minimal overhead.

## 🚀 Key Features

*   **Real-Time Monitoring**: Dynamic embeds that update automatically with player counts, map info, and status.
*   **Slash Command Integration**: Modern `/server` command for easy setup and interaction.
*   **Persistent State**: Monitoring configuration is saved locally, ensuring stability even after a restart.
*   **Ephemeral Player Lists**: Check who's online instantly without cluttering the chat history.
*   **Smart Rate Limiting**: Intelligent polling architecture to respect API limits while keeping data fresh.
*   **Plug-and-Play**: Simple `.env` configuration—no complex database setup required.

## 🛠️ Architecture & Tech Stack

This project is built using modern JavaScript standards to ensure high performance and easy extensibility:

*   **Runtime**: [Node.js](https://nodejs.org/) (v18+) - For non-blocking I/O and efficient event handling.
*   **Framework**: [Discord.js](https://discord.js.org/) (v14) - Utilizing the latest features of the Discord API.
*   **Data Source**: [BattleMetrics API](https://www.battlemetrics.com/developers/documentation) - The gold standard for game server data.
*   **State Management**: Local JSON - chosen for its simplicity and speed for this specific use case, avoiding the overhead of a full SQL database for lightweight configuration.

---

## 📋 Prerequisites

Before you begin, ensure you have the following ready:

1.  **Node.js**: Version 18.0.0 or higher.
2.  **Discord Bot Token**: Create an application in the [Discord Developer Portal](https://discord.com/developers/applications).
3.  **BattleMetrics Server ID**: The ID of the server(s) you wish to monitor (found in the URL of the server's BattleMetrics page).

---

## ⚡ Installation & Setup

Follow these steps to get your bot up and running in minutes.

### 1. Clone the Repository

```bash
git clone https://github.com/Etherinus/gmod-monitoring-bot.git
cd gmod-monitoring-bot
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment

Create a `.env` file in the root directory. You can copy the example file:

```bash
cp .env.example .env
# or on Windows
copy .env.example .env
```

**Fill in your details:**

```env
# Your Discord Bot Token (Required)
DISCORD_TOKEN=your_super_secret_token_here

# Your Discord Application ID (Required for slash commands)
CLIENT_ID=123456789012345678

# Optional: Specific Guild ID for faster command registration during dev
# Leave empty to register globally (takes up to 1 hour to propagate)
GUILD_ID=

# Update Interval in milliseconds (Default: 60000ms = 1 minute)
UPDATE_INTERVAL_MS=60000

# Auto-register commands on startup (Default: false)
AUTO_REGISTER_COMMANDS=true
```

### 4. Start the Bot

**For production:**
```bash
npm start
```

**For development (with hot-reload):**
```bash
npm run dev
```

---

## 📖 Usage Guide

### Commands

The bot uses modern **Slash Commands** for a cleaner user experience.

#### 1. Start Monitoring
Use the `/server` command to set up a monitoring message in the current channel.

*   **Command**: `/server [battlemetrics_id]`
*   **Example**: `/server 123456`
*   **Permissions**: Administrator only.
*   **Behavior**: The bot will send an initial status embed and continuously update it.

#### 2. Select Recent Server
If you've monitored servers before, simply type `/server` without an ID to pick from a list of recently monitored servers.

#### 3. View Players
Click the **"Online Players"** button on the monitoring embed to see a temporary (ephemeral) list of currently connected players.

---

## 📂 Project Structure

For developers looking to contribute or understand the codebase, here is the architectural overview:

```text
src/
├── commands/       # Slash command definitions (builders & handlers)
├── config/         # Configuration loading and validation logic
├── events/         # Discord event listeners (ready, interactionCreate)
├── services/       # Core business logic layer
│   ├── BattleMetricsService.js  # API wrapper and data fetching
│   ├── CommandService.js        # Command deployment utility
│   └── MonitoringStateService.js # JSON file persistence handler
├── utils/          # Shared helper functions (logging, formatting)
└── index.js        # Application entry point
```

---

## 🤝 Contributing

Contributions are what make the open-source community such an amazing place to learn, inspire, and create. Any contributions you make are **greatly appreciated**.

1.  Fork the Project
2.  Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3.  Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4.  Push to the Branch (`git push origin feature/AmazingFeature`)
5.  Open a Pull Request

---

## 📜 License

Distributed under the MIT License. See `LICENSE` for more information.

---

<div align="center">
  <sub>Built with ❤️ by <a href="https://github.com/Etherinus">Etherinus</a></sub>
</div>
