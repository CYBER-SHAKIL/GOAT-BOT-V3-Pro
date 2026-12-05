"use strict";

const utils = require("../utils");

module.exports = function (defaultFuncs, api, ctx) {
    return function changeThreadEmoji(emoji, threadID, callback) {
        const hasCallback = typeof callback === "function";
        let resolveFunc = () => {};
        let rejectFunc = () => {};
        const returnPromise = new Promise((resolve, reject) => {
            resolveFunc = resolve;
            rejectFunc = reject;
        });

        if (!hasCallback) {
            callback = function (err) {
                if (err) return rejectFunc(err);
                return resolveFunc();
            };
        }

        const form = {
            emoji_choice: emoji,
            thread_or_other_fbid: threadID
        };

        defaultFuncs
            .post(
                "https://www.facebook.com/messaging/save_thread_emoji/?source=thread_settings&__pc=EXP1%3Amessengerdotcom_pkg",
                ctx.jar,
                form
            )
            .then(utils.parseAndCheckLogin(ctx, defaultFuncs))
            .then(function (resData) {
                if (resData && resData.error === 1357031) {
                    throw new Error("This conversation could not be found. Send at least one message in the group and try again.");
                }
                if (resData && resData.error) {
                    throw resData;
                }
                callback(null);
            })
            .catch(function (err) {
                utils.error("changeThreadEmoji", err && (err.error || err.message || err));
                callback(err);
            });

        return hasCallback ? undefined : returnPromise;
    };
};
