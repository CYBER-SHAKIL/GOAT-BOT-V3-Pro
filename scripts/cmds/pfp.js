const profile = require("./Profile");

module.exports = {
  ...profile,
  config: {
    ...profile.config,
    name: "pfp",
    aliases: ["avatar"],
    shortDescription: "Show profile picture and available profile details"
  }
};