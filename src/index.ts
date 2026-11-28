import "dotenv/config";
import {
  Client,
  GatewayIntentBits,
  Partials,
  EmbedBuilder,
  TextChannel,
  Message,
} from "discord.js";
import { GameState } from "./gameState";

const DISCORD_TOKEN = process.env.DISCORD_TOKEN!;
const VIP_CHANNEL_ID = process.env.VIP_CHANNEL_ID!;
const PROMOTION_CHANNEL_ID = process.env.PROMOTION_CHANNEL_ID!;
const VIP_ROLE_ID = process.env.VIP_ROLE_ID!;
const OWNER_ID = process.env.OWNER_ID!;
const MIN_NUMBER = Number(process.env.MIN_NUMBER ?? 1);
const MAX_NUMBER = Number(process.env.MAX_NUMBER ?? 2500);

if (
  !DISCORD_TOKEN ||
  !VIP_CHANNEL_ID ||
  !PROMOTION_CHANNEL_ID ||
  !VIP_ROLE_ID ||
  !OWNER_ID
) {
  console.error(
    "Missing required environment variables. Check your .env file (see .env.example)."
  );
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
  ],
  partials: [Partials.Channel],
});

const COLOR_WIN = 0x57f287; 
const COLOR_INFO = 0x5865f2; 

type RewardType = "role" | "text";

interface GameChannelConfig {
  channelId: string;
  game: GameState;
  reward: RewardType;
}

const gameChannels: GameChannelConfig[] = [
  {
    channelId: VIP_CHANNEL_ID,
    game: new GameState(MIN_NUMBER, MAX_NUMBER, OWNER_ID, "VIP"),
    reward: "role",
  },
  {
    channelId: PROMOTION_CHANNEL_ID,
    game: new GameState(MIN_NUMBER, MAX_NUMBER, OWNER_ID, "Promotion"),
    reward: "text",
  },
];

client.once("ready", async () => {
  console.log(`Logged in as ${client.user?.tag}`);
  for (const config of gameChannels) {
    await config.game.notifyOwner(client);
  }
});

client.on("messageCreate", async (message: Message) => {
  try {
    if (message.author.bot) return;

    const config = gameChannels.find(
      (c) => c.channelId === message.channel.id
    );
    if (!config) return;

    const content = message.content.trim();

    if (!/^\d+$/.test(content)) return;

    const guess = parseInt(content, 10);
    if (guess < MIN_NUMBER || guess > MAX_NUMBER) return;

    if (config.game.isCorrect(guess)) {
      await message.react("✅");

      const channel = message.channel as TextChannel;
      let winEmbed: EmbedBuilder;

      if (config.reward === "role") {
        const member = await message.guild?.members.fetch(message.author.id);
        if (member) {
          try {
            await member.roles.add(VIP_ROLE_ID);
          } catch (err) {
            console.error("Failed to add VIP role:", err);
          }
        }

        winEmbed = new EmbedBuilder()
          .setColor(COLOR_WIN)
          .setTitle("🎉 Number Guessed!")
          .setDescription(
            `${message.author} won the guess the number game!\nThe number was **${guess}**.\nYou have been given the **VIP** role.`
          )
          .setTimestamp();
      } else {
        winEmbed = new EmbedBuilder()
          .setColor(COLOR_WIN)
          .setTitle("🎉 Number Guessed!")
          .setDescription(
            `${message.author} won the guess the number game!\nThe number was **${guess}**.\nYou have been promoted! @ the owner of the server for get your promotion.`
          )
          .setTimestamp();
      }

      await channel.send({
        content: `${message.author}`,
        embeds: [winEmbed],
      });

      await config.game.rollNewNumber(client);

      const newRoundEmbed = new EmbedBuilder()
        .setColor(COLOR_INFO)
        .setTitle("🔄 New Round Started")
        .setDescription(
          `You won the guess the number! A new number in ${MIN_NUMBER} to ${MAX_NUMBER} has been picked. Good luck!`
        )
        .setTimestamp();

      await channel.send({ embeds: [newRoundEmbed] });
    } else {
      await message.react("❌");
    }
  } catch (err) {
    console.error("Error handling message:", err);
  }
});

client.login(DISCORD_TOKEN);
