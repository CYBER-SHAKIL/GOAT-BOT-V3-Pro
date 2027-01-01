
const fs = require("fs");
const path = require("path");
const Canvas = require("canvas");

module.exports = {
  config: {
    name: "up",
    aliases: ["uptime", "upt"],
    version: "2.2",
    author: "𝗠𝗗 𝗦𝗛𝗔𝗞𝗜𝗟 𝗛𝗢𝗦𝗦𝗘𝗡",
    countDown: 5,
    role: 0,
    shortDescription: "Bot Status",
    longDescription: "Premium colorful system dashboard",
    category: "system",
    guide: "{p}uptime"
  },

  onStart: async function ({ message, api, event }) {
    const startTime = Date.now();
    let filePath;

    try {
      api.setMessageReaction("⏳", event.messageID, () => {}, true);

      const uptime = process.uptime();

      const hours = Math.floor(uptime / 3600);
      const minutes = Math.floor((uptime % 3600) / 60);
      const seconds = Math.floor(uptime % 60);

      const uptimeStr = `${hours}h ${minutes}m ${seconds}s`;

      const ping = Date.now() - startTime;

      const mem = process.memoryUsage();
      const memUsed = (mem.heapUsed / 1048576).toFixed(2);
      const memTotal = (mem.heapTotal / 1048576).toFixed(2);

      const memPercent = Math.min(
        (mem.heapUsed / mem.heapTotal) * 100,
        100
      ).toFixed(1);

      const cpu = process.cpuUsage();

      const cpuUsage = Math.min(
        ((cpu.user + cpu.system) / 1000000) % 100,
        100
      );

      const threads = process._getActiveHandles().length;
      const nodeVersion = process.version;
      const platform = process.platform.toUpperCase();

      // Canvas
      const W = 1400;
      const H = 1000;

      const canvas = Canvas.createCanvas(W, H);
      const ctx = canvas.getContext("2d");

      // Background
      const bg = ctx.createLinearGradient(0, 0, W, H);

      bg.addColorStop(0, "#020817");
      bg.addColorStop(0.5, "#07152D");
      bg.addColorStop(1, "#090B20");

      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Background glow
      function glow(x, y, radius, color) {
        const g = ctx.createRadialGradient(
          x, y, 0, x, y, radius
        );

        g.addColorStop(0, color);
        g.addColorStop(1, "rgba(0,0,0,0)");

        ctx.fillStyle = g;

        ctx.fillRect(
          x - radius,
          y - radius,
          radius * 2,
          radius * 2
        );
      }

      glow(150, 100, 450, "rgba(0,190,255,0.12)");
      glow(1250, 800, 500, "rgba(135,55,255,0.13)");

      // Helpers
      function roundRect(x, y, w, h, r, fill, stroke) {
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, r);

        if (fill) {
          ctx.fillStyle = fill;
          ctx.fill();
        }

        if (stroke) {
          ctx.strokeStyle = stroke;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }

      function gradient(x, y, w, h, colors) {
        const g = ctx.createLinearGradient(
          x, y, x + w, y + h
        );

        colors.forEach((c, i) => {
          g.addColorStop(i / (colors.length - 1), c);
        });

        return g;
      }

      function text(
        value,
        x,
        y,
        size,
        color,
        weight = "normal",
        align = "left"
      ) {
        ctx.font = `${weight} ${size}px Sans`;
        ctx.fillStyle = color;
        ctx.textAlign = align;
        ctx.fillText(String(value), x, y);
      }

      // Main frame
      roundRect(
        35, 30, 1330, 940, 35,
        "rgba(8,19,42,0.94)",
        "rgba(45,145,255,0.35)"
      );

      // Header
      text("SYSTEM MONITOR", 85, 90, 22, "#42DFFF", "bold");

      text(
        "Bot Dashboard",
        85, 150, 52, "#F5FAFF", "bold"
      );

      text(
        "Real-time performance overview",
        88, 190, 21, "#91A9C9"
      );

      // Navigation
      text("OVERVIEW", 820, 100, 18, "#51DFFF", "bold");
      text("ANALYTICS", 970, 100, 18, "#899DBD");
      text("SYSTEM", 1120, 100, 18, "#899DBD");

      // Online badge
      roundRect(
        1090, 135, 220, 48, 24,
        "rgba(0,220,170,0.12)",
        "rgba(0,230,180,0.45)"
      );

      ctx.fillStyle = "#36E9B0";
      ctx.beginPath();
      ctx.arc(1120, 159, 7, 0, Math.PI * 2);
      ctx.fill();

      text(
        "SYSTEM ONLINE",
        1140, 166, 17, "#58F2C4", "bold"
      );

      // Main uptime panel
      roundRect(
        75, 225, 1250, 265, 25,
        gradient(75, 225, 1250, 265, [
          "#102B4C",
          "#101D3E",
          "#17183F"
        ]),
        "rgba(53,174,255,0.48)"
      );

      text(
        "TOTAL BOT UPTIME",
        115, 275, 23, "#5DE5FF", "bold"
      );

      text(
        "Continuous running time",
        115, 310, 19, "#9BB7D6"
      );

      // Large uptime numbers
      const units = [
        { value: hours, label: "HOURS", x: 115 },
        { value: minutes, label: "MINUTES", x: 325 },
        { value: seconds, label: "SECONDS", x: 535 }
      ];

      units.forEach((item, i) => {
        const number = String(item.value).padStart(2, "0");

        text(
          number,
          item.x,
          425,
          92,
          gradient(item.x, 340, 160, 90, [
            "#FFFFFF",
            "#4EE8FF"
          ]),
          "bold"
        );

        text(
          item.label,
          item.x + 8,
          460,
          17,
          "#8FAED4",
          "bold"
        );

        if (i !== 2) {
          text(
            ":",
            item.x + 165,
            414,
            65,
            "#9B72FF",
            "bold"
          );
        }
      });

      // Analytics graph
      text(
        "LIVE ACTIVITY",
        870, 280, 18, "#A4C2E5", "bold"
      );

      text(
        "Performance overview",
        870, 310, 16, "#718EBA"
      );

      const graphX = 870;
      const graphY = 350;
      const graphW = 390;

      // Graph grid
      ctx.strokeStyle = "rgba(110,155,220,0.12)";
      ctx.lineWidth = 1;

      for (let i = 0; i < 4; i++) {
        const y = graphY + i * 30;

        ctx.beginPath();
        ctx.moveTo(graphX, y);
        ctx.lineTo(graphX + graphW, y);
        ctx.stroke();
      }

      // Graph curve
      const points = [
        [0, 65],
        [35, 50],
        [70, 68],
        [110, 30],
        [150, 55],
        [190, 62],
        [230, 12],
        [270, 48],
        [310, 60],
        [350, 28],
        [390, 35]
      ];

      function drawGraph() {
        ctx.beginPath();

        points.forEach(([px, py], i) => {
          const x = graphX + px;
          const y = graphY + py;

          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        });

        ctx.strokeStyle = "#9B55FF";
        ctx.lineWidth = 5;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.stroke();
      }

      ctx.shadowColor = "#8B4DFF";
      ctx.shadowBlur = 16;
      drawGraph();
      ctx.shadowBlur = 0;

      // Stats
      const stats = [
        {
          title: "NETWORK PING",
          value: `${ping} ms`,
          sub: "Response latency",
          color: "#42DFFF",
          percent: Math.min(ping / 10, 100)
        },
        {
          title: "MEMORY USAGE",
          value: `${memUsed} MB`,
          sub: `${memPercent}% of ${memTotal} MB`,
          color: "#A779FF",
          percent: Number(memPercent)
        },
        {
          title: "CPU LOAD",
          value: `${cpuUsage.toFixed(1)}%`,
          sub: "Runtime CPU indicator",
          color: "#FFB45F",
          percent: cpuUsage
        },
        {
          title: "NODE VERSION",
          value: nodeVersion,
          sub: `Platform: ${platform}`,
          color: "#35D9C0",
          percent: 100
        },
        {
          title: "ACTIVE HANDLES",
          value: threads,
          sub: "Runtime connections",
          color: "#5C9CFF",
          percent: Math.min(threads, 100)
        },
        {
          title: "BOT OWNER",
          value: "𝗠𝗗 𝗦𝗛𝗔𝗞𝗜𝗟 𝗛𝗢𝗦𝗦𝗘𝗡",
          sub: "Administrator",
          color: "#F5A4FF",
          percent: 100
        }
      ];

      const positions = [
        [75, 520],
        [710, 520],
        [75, 665],
        [710, 665],
        [75, 810],
        [710, 810]
      ];

      stats.forEach((s, i) => {
        const [x, y] = positions[i];
        const w = 615;
        const h = 125;

        roundRect(
          x, y, w, h, 20,
          "#112440",
          "rgba(74,139,210,0.30)"
        );

        // Accent indicator
        roundRect(
          x + 20,
          y + 23,
          7,
          78,
          4,
          s.color
        );

        text(
          s.title,
          x + 45,
          y + 38,
          17,
          "#9AB4D5",
          "bold"
        );

        text(
          s.value,
          x + 45,
          y + 82,
          s.title === "BOT OWNER" ? 27 : 34,
          s.color,
          "bold"
        );

        text(
          s.sub,
          x + 45,
          y + 108,
          15,
          "#849CBF"
        );

        // Progress bar
        roundRect(
          x + 420,
          y + 94,
          160,
          7,
          4,
          "#263B5C"
        );

        roundRect(
          x + 420,
          y + 94,
          Math.max(0, 160 * s.percent / 100),
          7,
          4,
          s.color
        );

        // Percentage
        text(
          `${Number(s.percent).toFixed(0)}%`,
          x + 580,
          y + 80,
          16,
          "#C6D9F5",
          "bold",
          "right"
        );
      });

      // Footer
      ctx.strokeStyle = "rgba(70,135,220,0.20)";
      ctx.beginPath();
      ctx.moveTo(80, 950);
      ctx.lineTo(1320, 950);
      ctx.stroke();

      text(
        "POWERED BY MD SHAKIL HOSSEN",
        W / 2,
        953,
        16,
        "#819BC1",
        "bold",
        "center"
      );

      // Save image
      filePath = path.join(
        __dirname,
        `uptime-${Date.now()}.png`
      );

      fs.writeFileSync(
        filePath,
        canvas.toBuffer("image/png")
      );

      api.setMessageReaction(
        "✅",
        event.messageID,
        () => {},
        true
      );

      // Centered reply text
      const replyText =
        "◢◤━━━━━━━━━━━━━━━━◥◣\n" +
        "      𝗚𝗢𝗔𝗧 𝗕𝗢𝗧 𝗩𝟯 𝗨𝗣𝗧𝗜𝗠𝗘\n" +
        "        𝗦𝗧𝗔𝗧𝗨𝗦: 🟢 𝗢𝗡𝗟𝗜𝗡𝗘\n" +
        "          𝗢𝗪𝗡𝗘𝗥:𓆩𝗦𝗵𝗮𝗸𝗶𝗹𓆪\n" +
        "◥◣━━━━━━━━━━━━━━━━◢◤";

      await message.reply({
        body: replyText,
        attachment: fs.createReadStream(filePath)
      });

      // Auto cleanup
      setTimeout(() => {
        try {
          if (filePath && fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
          }
        } catch (err) {
          console.error("Cleanup error:", err);
        }
      }, 10000);

    } catch (err) {
      console.error("Uptime error:", err);

      api.setMessageReaction(
        "❌",
        event.messageID,
        () => {},
        true
      );

      message.reply("❌ Dashboard generate problem.");

      if (filePath && fs.existsSync(filePath)) {
        try {
          fs.unlinkSync(filePath);
        } catch (e) {}
      }
    }
  }
};
