/**
 * SHAKIL BOT V3
 * Customized by 𝗠𝗗 𝗦𝗛𝗔𝗞𝗜𝗟 𝗛𝗢𝗦𝗦𝗘𝗡
 * FCA: xnil-ypb-fca
 * Base: GoatBot V2
 */

// ——————— SINGLE INSTANCE GUARD ———————
// Must be first: claims lock & shuts down older instances automatically
require('./bot/singleInstance').start();

process.on('unhandledRejection', (reason, promise) => {
        try {
                const log = require('./logger/log.js');
                log.warn('UNHANDLED_REJECTION', String(reason?.stack || reason));
        } catch { console.warn('[UNHANDLED_REJECTION]', reason); }
});
process.on('uncaughtException', (error) => {
        try {
                const log = require('./logger/log.js');
                log.err('UNCAUGHT_EXCEPTION', String(error?.stack || error));
        } catch { console.error('[UNCAUGHT_EXCEPTION]', error); }
        // Do NOT exit — let the bot recover unless it's a fatal error
});
process.on('SIGTERM', () => {
        console.log('[SIGTERM] Graceful shutdown...');
        setTimeout(() => process.exit(0), 3000);
});
process.on('SIGINT', () => {
        console.log('[SIGINT] Ctrl+C received. Exiting...');
        process.exit(0);
});

const axios = require("axios");
const fs = require("fs-extra");
const google = require("googleapis").google;
const nodemailer = require("nodemailer");
const { execSync } = require('child_process');
const log = require('./logger/log.js');
const path = require("path");

process.env.BLUEBIRD_W_FORGOTTEN_RETURN = 0; // Disable warning: "Warning: a promise was created in a handler but was not returned from it"

function validJSON(pathDir) {
        try {
                if (!fs.existsSync(pathDir))
                        throw new Error(`File "${pathDir}" not found`);
                execSync(`npx jsonlint "${pathDir}"`, { stdio: 'pipe' });
                return true;
        }
        catch (err) {
                let msgError = err.message;
                msgError = msgError.split("\n").slice(1).join("\n");
                const indexPos = msgError.indexOf("    at");
                msgError = msgError.slice(0, indexPos != -1 ? indexPos - 1 : msgError.length);
                throw new Error(msgError);
        }
}

const { NODE_ENV } = process.env;
const dirConfig = path.normalize(`${__dirname}/config.json`);
const dirConfigCommands = path.normalize(`${__dirname}/configCommands.json`);
const dirAccount = path.normalize(`${__dirname}/account.txt`);

for (const pathDir of [dirConfig, dirConfigCommands]) {
        try {
                validJSON(pathDir);
        }
        catch (err) {
                log.error("CONFIG", `Invalid JSON file "${pathDir.replace(__dirname, "")}":\n${err.message.split("\n").map(line => `  ${line}`).join("\n")}\nPlease fix it and restart bot`);
                process.exit(0);
        }
}
const config = require(dirConfig);
const MAIN_OWNER_UID = "61595978663077";
const LEGACY_OWNER_UID = "61590868708526";
if (config.whiteListMode?.whiteListIds && Array.isArray(config.whiteListMode.whiteListIds))
        config.whiteListMode.whiteListIds = config.whiteListMode.whiteListIds.map(id => id.toString());

// ─── SECURE ENV VAR OVERRIDES ─────────────────────────────────────────────────
// Set these in Replit Secrets / Railway / Render env panel to keep sensitive
// IDs out of the git repository. They override config.json values at runtime.
// The main owner is fixed in source so an old hosting OWNER_UID cannot override ownership.
if (process.env.OWNER_UID && process.env.OWNER_UID.trim() !== MAIN_OWNER_UID)
        log.warn("OWNER", "Ignoring OWNER_UID environment override; main owner is fixed by the bot configuration.");
config.ownerUID = MAIN_OWNER_UID;
if (process.env.ADMIN_BOT) {
        config.adminBot = process.env.ADMIN_BOT.split(",").map(id => id.trim()).filter(Boolean);
}
if (process.env.OWNER_THREAD) {
        config.ownerThread = process.env.OWNER_THREAD.trim();
}
if (process.env.VIP_USERS) {
        config.vipUsers = process.env.VIP_USERS.split(",").map(id => id.trim()).filter(Boolean);
}
// Restore account.txt from APPSTATE env var if the file is missing (cold deploy)
(function ensureAccountTxt() {
        if (process.env.APPSTATE && (!fs.existsSync(dirAccount) || fs.readFileSync(dirAccount, "utf8").trim().length < 10)) {
                try {
                        fs.writeFileSync(dirAccount, process.env.APPSTATE.trim(), "utf8");
                        log.info("APPSTATE", "account.txt restored from APPSTATE environment variable.");
                } catch (e) {
                        log.warn("APPSTATE", "Failed to write account.txt from APPSTATE: " + e.message);
                }
        }
})();
// Keep owner separate from bot-admin and VIP lists; ignore the previous owner UID.
config.adminBot = [...new Set((Array.isArray(config.adminBot) ? config.adminBot : []).map(String))]
        .filter(uid => uid !== MAIN_OWNER_UID && uid !== LEGACY_OWNER_UID);
config.vipUsers = [...new Set((Array.isArray(config.vipUsers) ? config.vipUsers : []).map(String))]
        .filter(uid => uid !== MAIN_OWNER_UID && uid !== LEGACY_OWNER_UID);

// ──────────────────────────────────────────────────────────────────────────────

const configCommands = require(dirConfigCommands);

global.GoatBot = {
        startTime: Date.now() - process.uptime() * 1000, // time start bot (ms)
        commands: new Map(), // store all commands
        eventCommands: new Map(), // store all event commands
        commandFilesPath: [], // [{ filePath: "", commandName: [] }
        eventCommandsFilesPath: [], // [{ filePath: "", commandName: [] }
        aliases: new Map(), // store all aliases
        onFirstChat: [], // store all onFirstChat [{ commandName: "", threadIDsChattedFirstTime: [] }}]
        onChat: [], // store all onChat
        onEvent: [], // store all onEvent
        onReply: new Map(), // store all onReply
        onReaction: new Map(), // store all onReaction
        onAnyEvent: [], // store all onAnyEvent
        config, // store config
        configCommands, // store config commands
        envCommands: {}, // store env commands
        envEvents: {}, // store env events
        envGlobal: {}, // store env global
        reLoginBot: function () { }, // function relogin bot, will be set in bot/login/login.js
        Listening: null, // store current listening handle
        oldListening: [], // store old listening handle
        callbackListenTime: {}, // store callback listen 
        storage5Message: [], // store 5 message to check listening loop
        fcaApi: null, // store fca api
        botID: null // store bot id
};

global.db = {
        // all data
        allThreadData: [],
        allUserData: [],
        allDashBoardData: [],
        allGlobalData: [],

        // model
        threadModel: null,
        userModel: null,
        dashboardModel: null,
        globalModel: null,

        // handle data
        threadsData: null,
        usersData: null,
        dashBoardData: null,
        globalData: null,

        receivedTheFirstMessage: {}

        // all will be set in bot/login/loadData.js
};

global.client = {
        dirConfig,
        dirConfigCommands,
        dirAccount,
        countDown: {},
        cache: {},
        database: {
                creatingThreadData: [],
                creatingUserData: [],
                creatingDashBoardData: [],
                creatingGlobalData: []
        },
        commandBanned: configCommands.commandBanned
};

const utils = require("./utils.js");
global.utils = utils;
const { colors } = utils;

global.temp = {
        createThreadData: [],
        createUserData: [],
        createThreadDataError: [], // Can't get info of groups with instagram members
        filesOfGoogleDrive: {
                arraybuffer: {},
                stream: {},
                fileNames: {}
        },
        contentScripts: {
                cmds: {},
                events: {}
        }
};

// watch dirConfigCommands file and dirConfig
const watchAndReloadConfig = (dir, type, prop, logName) => {
        let lastModified = fs.statSync(dir).mtimeMs;
        let isFirstModified = true;

        fs.watch(dir, (eventType) => {
                if (eventType === type) {
                        const oldConfig = global.GoatBot[prop];

                        // wait 200ms to reload config
                        setTimeout(() => {
                                try {
                                        // if file change first time (when start bot, maybe you know it's called when start bot?) => not reload
                                        if (isFirstModified) {
                                                isFirstModified = false;
                                                return;
                                        }
                                        // if file not change => not reload
                                        if (lastModified === fs.statSync(dir).mtimeMs) {
                                                return;
                                        }
                                        global.GoatBot[prop] = JSON.parse(fs.readFileSync(dir, 'utf-8'));
                                        log.success(logName, `Reloaded ${dir.replace(process.cwd(), "")}`);
                                }
                                catch (err) {
                                        log.warn(logName, `Can't reload ${dir.replace(process.cwd(), "")}`);
                                        global.GoatBot[prop] = oldConfig;
                                }
                                finally {
                                        lastModified = fs.statSync(dir).mtimeMs;
                                }
                        }, 200);
                }
        });
};

watchAndReloadConfig(dirConfigCommands, 'change', 'configCommands', 'CONFIG COMMANDS');
watchAndReloadConfig(dirConfig, 'change', 'config', 'CONFIG');

global.GoatBot.envGlobal = global.GoatBot.configCommands.envGlobal;
global.GoatBot.envCommands = global.GoatBot.configCommands.envCommands;
global.GoatBot.envEvents = global.GoatBot.configCommands.envEvents;

// ———————————————— LOAD LANGUAGE ———————————————— //
const getText = global.utils.getText;

// ———————————————— AUTO RESTART ———————————————— //
if (config.autoRestart) {
        const time = config.autoRestart.time;
        if (!isNaN(time) && time > 0) {
                utils.log.info("AUTO RESTART", getText("Goat", "autoRestart1", utils.convertTime(time, true)));
                setTimeout(() => {
                        utils.log.info("AUTO RESTART", "Restarting...");
                        process.exit(2);
                }, time);
        }
        else if (typeof time == "string" && time.match(/^((((\d+,)+\d+|(\d+(\/|-|#)\d+)|\d+L?|\*(\/\d+)?|L(-\d+)?|\?|[A-Z]{3}(-[A-Z]{3})?) ?){5,7})$/gmi)) {
                utils.log.info("AUTO RESTART", getText("Goat", "autoRestart2", time));
                const cron = require("node-cron");
                cron.schedule(time, () => {
                        utils.log.info("AUTO RESTART", "Restarting...");
                        process.exit(2);
                });
        }
}

(async () => {
        // ———————————————— SETUP MAIL ———————————————— //
        const { gmailAccount } = config.credentials;
        const { email, clientId, clientSecret, refreshToken } = gmailAccount;

        if (email && clientId && clientSecret && refreshToken) {
                const OAuth2 = google.auth.OAuth2;
                const OAuth2_client = new OAuth2(clientId, clientSecret);
                OAuth2_client.setCredentials({ refresh_token: refreshToken });
                let accessToken;
                try {
                        accessToken = await OAuth2_client.getAccessToken();
                }
                catch (err) {
                        log.warn("GMAIL", "Google API token expired or invalid. Gmail features disabled.");
                }
                if (accessToken) {
                        const transporter = nodemailer.createTransport({
                                host: 'smtp.gmail.com',
                                service: 'Gmail',
                                auth: {
                                        type: 'OAuth2',
                                        user: email,
                                        clientId,
                                        clientSecret,
                                        refreshToken,
                                        accessToken
                                }
                        });

                        async function sendMail({ to, subject, text, html, attachments }) {
                                const _transporter = nodemailer.createTransport({
                                        host: 'smtp.gmail.com',
                                        service: 'Gmail',
                                        auth: {
                                                type: 'OAuth2',
                                                user: email,
                                                clientId,
                                                clientSecret,
                                                refreshToken,
                                                accessToken
                                        }
                                });
                                const mailOptions = { from: email, to, subject, text, html, attachments };
                                return await _transporter.sendMail(mailOptions);
                        }

                        global.utils.sendMail = sendMail;
                        global.utils.transporter = transporter;
                }
        }
        else {
                log.info("GMAIL", "Gmail credentials not configured. Gmail features disabled.");
                global.utils.sendMail = async () => { throw new Error("Gmail not configured"); };
        }

        // ———————————————— CHECK VERSION ———————————————— //
        try {
                const { data: { version } } = await axios.get("https://raw.githubusercontent.com/ntkhang03/Goat-Bot-V2/main/package.json");
                const currentVersion = require("./package.json").version;
                if (compareVersion(version, currentVersion) === 1)
                        utils.log.master("NEW VERSION", getText(
                                "Goat",
                                "newVersionDetected",
                                colors.gray(currentVersion),
                                colors.hex("#eb6a07", version),
                                colors.hex("#eb6a07", "node update")
                        ));
        }
        catch (err) {
                log.warn("VERSION CHECK", "Could not check for updates: " + err.message);
        }

        // —————————— CHECK FOLDER GOOGLE DRIVE —————————— //
        try {
                const parentIdGoogleDrive = await utils.drive.checkAndCreateParentFolder("GoatBot");
                utils.drive.parentID = parentIdGoogleDrive;
        }
        catch (err) {
                log.warn("GOOGLE DRIVE", "Could not connect to Google Drive: " + err.message);
        }

        // ———————————————————— LOGIN ———————————————————— //
        require(`./bot/login/login.js`);
})();

function compareVersion(version1, version2) {
        const v1 = version1.split(".");
        const v2 = version2.split(".");
        for (let i = 0; i < 3; i++) {
                if (parseInt(v1[i]) > parseInt(v2[i]))
                        return 1; // version1 > version2
                if (parseInt(v1[i]) < parseInt(v2[i]))
                        return -1; // version1 < version2
        }
        return 0; // version1 = version2
}
