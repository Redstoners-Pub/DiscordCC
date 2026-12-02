import { system } from "@minecraft/server";
import { webhookSend } from "../../../utilities/webhookSend";
import { botSend } from "../../../utilities/botSend";

system.afterEvents.scriptEventReceive.subscribe(event => {
    // Ignore script events belonging to other add-ons.
    if (
        event.id !== "discordcc:botSend" &&
        event.id !== "discordcc:webhookSend"
    ) {
        return;
    }

    let data;

    try {
        data = JSON.parse(event.message);
    } catch (error) {
        console.warn(
            `[DiscordCC] Invalid JSON received from ${event.id}: ${error}`
        );
        return;
    }

    if (event.id === "discordcc:botSend") {
        void botSend(data);
    } else if (event.id === "discordcc:webhookSend") {
        void webhookSend(data);
    }
});
