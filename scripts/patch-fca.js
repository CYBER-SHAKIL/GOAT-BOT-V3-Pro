"use strict";
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const nodeModules = path.join(__dirname, "../node_modules");
const sendMessagePaths = [
    path.join(nodeModules, ".pnpm/xnil-ypb-fca@1.1.3_undici@7.27.2/node_modules/xnil-ypb-fca/src/apis/sendMessage.js"),
    path.join(nodeModules, "xnil-ypb-fca/src/apis/sendMessage.js")
];

function patchSendMessage(filePath) {
    if (!fs.existsSync(filePath)) return false;
    let content = fs.readFileSync(filePath, "utf8");
    if (content.includes("threadID.toString().length <= 15")) {
        content = content.replace("threadID.toString().length <= 15", "threadID.toString().length < 15");
        fs.writeFileSync(filePath, content, "utf8");
        console.log("[patch-fca] Fixed sendMessage.js in", filePath);
    } else if (content.includes("threadID.toString().length < 15")) {
        console.log("[patch-fca] sendMessage.js already patched in", filePath);
    } else {
        console.log("[patch-fca] sendMessage.js target pattern not found in", filePath);
    }
    return true;
}

function findPackageFiles() {
    try {
        return execSync(
            `find "${nodeModules}" -path "*/xnil-ypb-fca/src/apis/sendMessage.js" 2>/dev/null`,
            { stdio: ["ignore", "pipe", "ignore"] }
        ).toString().trim().split("\n").filter(Boolean);
    } catch (_) {
        return [];
    }
}

const discoveredFiles = [...new Set([...sendMessagePaths, ...findPackageFiles()])];
for (const filePath of discoveredFiles) {
    patchSendMessage(filePath);
}

const emojiPatchSource = path.join(__dirname, "fca-patches/changeThreadEmoji.js");
if (!fs.existsSync(emojiPatchSource)) {
    console.warn("[patch-fca] changeThreadEmoji patch source is missing:", emojiPatchSource);
} else {
    const apiDirectories = new Set(
        discoveredFiles
            .filter(filePath => fs.existsSync(filePath))
            .map(filePath => path.dirname(filePath))
    );

    for (const apiDirectory of apiDirectories) {
        const target = path.join(apiDirectory, "changeThreadEmoji.js");
        try {
            fs.copyFileSync(emojiPatchSource, target);
            console.log("[patch-fca] Installed changeThreadEmoji API method in", target);
        } catch (error) {
            console.error("[patch-fca] Could not install changeThreadEmoji:", error.message);
        }
    }

    if (apiDirectories.size === 0) {
        console.warn("[patch-fca] xnil-ypb-fca API directory was not found; emoji method was not installed.");
    }
}
