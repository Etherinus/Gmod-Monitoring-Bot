<div align="center">
  <h1>GMod Monitoring Bot</h1>
  <p>Discord bot that shows live Garry's Mod server stats and gorgeous info embeds</p>
  <p>
    <img src="https://img.shields.io/badge/Node.js-18%2B-339933?style=for-the-badge&logo=node.js&logoColor=white" alt="Node 18+">
    <img src="https://img.shields.io/github/stars/Etherinus/Gmod-Monitoring-Bot?style=for-the-badge" alt="GitHub stars">
    <img src="https://img.shields.io/badge/License-MIT-FFB000?style=for-the-badge" alt="MIT License">
  </p>
</div>

---

## 🔥 Features

* **Live player count** – queries your GMod server via Source Query / A2S and shows `[current/max]` in bot presence
* **Status embeds** – periodic embeds with map, players, queue, lag, next restart
* **Informational panels** – static embeds with connection info, workshop collection, rules, etc.
* **Slash‑command setup** – `/set-gmod-monitor` and `/stop-gmod-monitor` for admins
* **Configurable interval** – 1–60 minutes between polls (default 5 min)
* **No database** – settings stored in JSON under `data/`

---

## 📸 Screenshots

<p align="center">
  <img src="https://i.imgur.com/62X7qW1.png" alt="Main Monitoring Message" width="460"><br>
  <img src="https://i.imgur.com/39fiXwO.png" alt="Player List (ephemeral message)" width="460">
</p>

---

## ⚙️ Requirements

| component              | version                             |
| ---------------------- | ----------------------------------- |
| Node.js                | 18+                                 |
| Discord.js             | v14                                 |
| Gateway Intents        | Guilds GuildMessages MessageContent |
| Gamedig / Source Query | built‑in                            |

---

## 🚀 Quick start

```bash
git clone https://github.com/Etherinus/Gmod-Monitoring-Bot.git
cd Gmod-Monitoring-Bot
npm install
```

### Environment variables

Create a `.env` file in project root:

```dotenv
TOKEN=YOUR_DISCORD_BOT_TOKEN
CLIENT_ID=YOUR_APP_ID
GUILD_ID=TEST_GUILD_ID            # remove for global commands
SERVER_IP=1.2.3.4                 # GMod server IP
SERVER_PORT=27015                 # query port (not game port, usually 27015)
INTERVAL=5m                       # 1m–60m
CHANNEL_ID=000000000000000000     # optional – embed output channel
```

* `SERVER_IP` / `SERVER_PORT` – address used for A2S queries
* `INTERVAL` – how often to poll (default 5 min)
* `CHANNEL_ID` – if set, embeds are posted there – otherwise presence only

### Register slash commands

```bash
npm run register
```

### Run

```bash
npm start # production
npm run dev # dev with nodemon
```

---

## 🛠️ Commands

| command              | purpose                                             |
| -------------------- | --------------------------------------------------- |
| `/set-gmod-monitor`  | add or update monitored server (IP / port / colour) |
| `/stop-gmod-monitor` | remove server from monitoring                       |
| `/setserverinfo`     | create or overwrite info embed                      |
| `/addembed`          | append extra info embed                             |
| `/removeembed`       | delete info embed by index                          |

(Admin only)

---

## 🗂️ Project structure

```bash
src/
  commands/ # slash commands
  events/   # Discord events
  services/ # QueryService, EmbedService, MonitorService
  utils/    # helpers & logger
  config/   # env + defaults
```

`data/` holds JSON with embed + monitor configs.

---

## ⚙️ How it works

1. Bot logs in, loads env + JSON.
2. Every `INTERVAL` `QueryService` runs `gamedig` to fetch current player count / map.
3. Presence set to `▶ [players/max] on <map>`.
4. `MonitorService` builds/edits a single embed message with status details.
5. Info embeds are managed separately by `/setserverinfo` etc.

---

## 🧰 Tech stack

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-18%2B-339933?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js">
  <img src="https://img.shields.io/badge/Discord.js-v14-5865F2?style=for-the-badge&logo=discord&logoColor=white" alt="Discord.js">
  <img src="https://img.shields.io/badge/Gamedig-Source%20Query-FF5500?style=for-the-badge" alt="gamedig">
  <img src="https://img.shields.io/badge/Winston-Logger-8A2BE2?style=for-the-badge" alt="winston">
</p>

---

## 🙌 Support

Open an Issue or contact the author on Discord: **etherinus**

---

## 📄 License

MIT – see `LICENSE`
