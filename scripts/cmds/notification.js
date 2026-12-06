const { getStreamsFromAttachment } = global.utils;
const MEDIA_TYPES = ["photo", "png", "animated_image", "video", "audio", "file"];

module.exports = {
  config: {
    name: "notification",
    aliases: ["notify", "noti"],
    version: "2.1",
    author: "SHAKIL | Modified by 𝗦𝗛𝗔𝗞𝗜𝗟",
    countDown: 5,
    role: 2,
    description: { en: "Broadcast a message or replied media to all bot groups" },
    category: "owner",
    guide: { en: "{pn} <text> — or reply to text/photo/video/GIF/voice with {pn}" },
    envConfig: { delayPerGroup: 350 }
  },

  langs: {
    en: {
      missingMessage: "⚠️ Reply to a message/media or type the notification text.",
      sendingNotification: "⏳ Sending notification to %1 groups...",
      sentNotification: "✅ Successfully sent to %1 groups.",
      errorSendingNotification: "❌ Failed for %1 groups."
    }
  },

  onStart: async function ({ message, api, event, args, commandName, envCommands, threadsData, getLang }) {
    const delay = Math.max(150, Number(
      envCommands?.[commandName]?.delayPerGroup ??
      envCommands?.notification?.delayPerGroup ?? 350
    ));

    const replied = event.messageReply || null;
    const sourceAttachments = [
      ...(event.attachments || []),
      ...(replied?.attachments || [])
    ].filter(item => item?.url && (!item.type || MEDIA_TYPES.includes(item.type)));

    const textParts = [];
    if (replied?.body?.trim()) textParts.push(replied.body.trim());
    if (args?.length) textParts.push(args.join(" ").trim());
    const notificationText = textParts.filter(Boolean).join("\\n\\n");

    if (!notificationText && sourceAttachments.length === 0)
      return message.reply(getLang("missingMessage"));

    const body = [
      "🔔 𝗡𝗢𝗧𝗜𝗙𝗜𝗖𝗔𝗧𝗜𝗢𝗡",
      "━━━━━━━━━━━━━━━━━━",
      notificationText,
      "━━━━━━━━━━━━━━━━━━",
      "📢 From: GOAT BOT Admin"
    ].filter(Boolean).join("\\n");

    const allThreads = await threadsData.getAll();
    const groups = allThreads.filter(thread =>
      thread.isGroup &&
      thread.members?.some(member =>
        String(member.userID) === String(api.getCurrentUserID()) && member.inGroup !== false
      )
    );

    await message.reply(getLang("sendingNotification", groups.length));

    let success = 0;
    let failed = 0;
    for (const thread of groups) {
      try {
        // Streams are one-shot. Recreate them for every destination group.
        const attachment = sourceAttachments.length
          ? await getStreamsFromAttachment(sourceAttachments)
          : [];
        const payload = {
          body,
          ...(attachment.length ? { attachment } : {})
        };
        await api.sendMessage(payload, thread.threadID);
        success++;
      } catch (error) {
        failed++;
        console.error("[NOTIFICATION SEND ERROR]", thread.threadID, error?.message || error);
      }
      await new Promise(resolve => setTimeout(resolve, delay));
    }

    return message.reply(
      "📣 𝗕𝗥𝗢𝗔𝗗𝗖𝗔𝗦𝗧 𝗥𝗘𝗦𝗨𝗟𝗧\\n━━━━━━━━━━━━━━━━━━\\n" +
      "✅ Sent: " + success + "\\n" +
      "❌ Failed: " + failed + "\\n" +
      "👥 Total groups: " + groups.length
    );
  }
};
