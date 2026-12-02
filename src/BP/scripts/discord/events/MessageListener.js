import { world, system } from "@minecraft/server"
import { http, HttpRequest, HttpHeader, HttpRequestMethod } from "@minecraft/server-net"
import { config } from "../../config.js"
import { guilds } from "../Client.js";

function deliver(format, name, message, replyUser = "") {
  const parts = format.split("$message").map(part => part.replace(/\$user|\$replyUser/g, token => token === "$user" ? name : replyUser));
  const payload = encodeURIComponent(JSON.stringify({ message, formatParts: parts }));
  system.run(() => {
    try {
      world.getDimension("overworld").runCommand(`scriptevent rsp:discord_chat ${payload}`);
    } catch (error) {
      console.warn(`[DiscordCC] RSP relay failed: ${error}`);
      world.sendMessage(parts.join(message));
    }
  });
}

export async function MessageListener(data) {
  if(data.channel_id !== config.main.relayChannel || data.author.bot || !config.alerts.discordChat) return;
  
  // Assigning color name and unicode role
  let prefixName;
  if(guilds.get(data.guild_id).owner_id === data.author.id) {
    prefixName = `§e `
  } else if(data.member?.roles.some(r => config.main.moderatorRoles.includes(r))) {
    prefixName = `§d `
  } else {
    prefixName = `§3`
  }
  const name = `${prefixName}${data.author.global_name || data.author.username}`

  if(data.message_reference?.message_id) {
    const request = new HttpRequest(
        `https://discord.com/api/v10/channels/${config.main.relayChannel}/messages/${data.message_reference.message_id}`
    );
    request.method = HttpRequestMethod.Get;
    request.headers = [
        new HttpHeader(
            "Authorization",
            `Bot ${config.main.botToken}`
        )
    ];

    const res = await http.request(request);
    if(res.status === 200) {
      const replyData =  JSON.parse(res.body)
      deliver(config.discordReplyToMessageFormat, name, data.content, replyData.author.global_name || replyData.author.username)
    }
  } else {
    deliver(config.discordMessageFormat, name, data.content)
  }
}