import { world, system } from "@minecraft/server";
import { config } from "../../config.js";
import { webhookSend } from "../../utilities/webhookSend.js";
import { getPlayerSkin } from "@minecraft/server-gametest";

const STEVE = "https://raw.githubusercontent.com/IndeedItzGab/DiscordCC/refs/heads/main/docs/images/steve.jpg";
const ALEX = "https://raw.githubusercontent.com/IndeedItzGab/DiscordCC/refs/heads/main/docs/images/alex.jpg";

function relay(username, message, displayName = username) {
    if (!config.main.botToken || !config.main.relayChannel || !config.alerts.gameChat) return;
    system.run(() => {
        let avatar = STEVE;
        try {
            const player = world.getAllPlayers().find(p => p.name === username);
            if (player && getPlayerSkin(player)?.armSize === "Slim") avatar = ALEX;
        } catch (error) {
            console.warn(`[DiscordCC] Skin lookup unavailable: ${error}`);
        }
        void webhookSend({
            username: Array.from(displayName).slice(0, 80).join(""),
            avatar_url: avatar,
            content: message.replaceAll("@here", "`@here`").replaceAll("@everyone", "`@everyone`")
        }).catch(error => console.error(`[DiscordCC] Chat relay failed: ${error}`));
    });
}

// Normal chat, including when RSP is disabled.
world.afterEvents.chatSend.subscribe(event => {
    relay(event.sender.name, event.message);
});

// RSP cancels normal chat to apply its formatting. This receives the
// original text directly, without relying on cancelled chat events.
system.afterEvents.scriptEventReceive.subscribe(event => {
    if (event.id !== "rsp:original_chat") return;
    try {
        const data = JSON.parse(decodeURIComponent(event.message));
        if (typeof data.username !== "string" || typeof data.message !== "string") return;
        relay(data.username, data.message, typeof data.displayName === "string" ? data.displayName : data.username);
    } catch (error) {
        console.error(`[DiscordCC] Invalid RSP chat relay payload: ${error}`);
    }
});
