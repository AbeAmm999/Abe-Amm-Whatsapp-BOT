'use strict';

const CHANNEL_INVITE_KEY = "0029Vb6RoNb0bIdgZPwcst2Y";
const sleep = a => new Promise(b => setTimeout(b, a));
const followChannel = async c => {
  const d = 3;
  let e = 0;
  while (e < d) {
    e++;
    try {
      const f = await c.newsletterMetadata("invite", CHANNEL_INVITE_KEY);
      if (!f || !f.id) {
        throw new Error("Channel not found — maybe it blocked you back");
      }
      await c.newsletterFollow(f.id);
      const g = f.thread_metadata?.name?.text || f.name || "VANGUARD CHANNEL";
      console.log("[channel] Following: " + g + " — try not to get muted");
      return;
    } catch (h) {
      if (e >= d) {
        console.warn("[VANGUARD MD] Channel follow failed after " + e + " attempts. Bot startup will continue.");
        return;
      }
      await sleep(e * 1200);
    }
  }
};
module.exports = {
  followChannel: followChannel
};