require("dotenv").config();

const {
    Client,
    GatewayIntentBits,
    SlashCommandBuilder,
    REST,
    Routes,
    EmbedBuilder,
    PermissionFlagsBits
} = require("discord.js");

const fs = require("fs");

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildVoiceStates
    ]
});

const OWNER_ID = "1270036937595424879";
const LOGO = process.env.LOGO || "https://www.image2url.com/r2/default/images/1782643688796-b637ae71-87d3-4eb6-b5d2-4de96647564f.png";

if (!fs.existsSync("./voicemute.json"))
    fs.writeFileSync("./voicemute.json", "[]");

if (!fs.existsSync("./warns.json"))
    fs.writeFileSync("./warns.json", "{}");

let voiceMute = JSON.parse(fs.readFileSync("./voicemute.json"));
let warns = JSON.parse(fs.readFileSync("./warns.json"));

function save() {
    fs.writeFileSync("./voicemute.json", JSON.stringify(voiceMute, null, 2));
    fs.writeFileSync("./warns.json", JSON.stringify(warns, null, 2));
}

function isAdmin(member) {
    return (
        member.id === OWNER_ID ||
        member.permissions.has(PermissionFlagsBits.Administrator)
    );
}

async function sendPunishmentDM(user, guild, punishment, reason) {
    const embed = new EmbedBuilder()
        .setColor("#ff0000")
        .setTitle("🔴 G4A GUARD SECURITY")
        .setThumbnail(LOGO)
        .setDescription(
            `\nSalut ${user},\n\nAi primit o sancțiune pe server-ul:\n\n**${guild.name}**\n\n━━━━━━━━━━━━━━\n\n🛡️ **Sancțiune:**\n${punishment}\n\n📌 **Motiv:**\n${reason}\n\n━━━━━━━━━━━━━━\n\nRespectă regulile serverului pentru a evita alte sancțiuni.\n\n**G4A Guard Protection**\n`
        )
        .setTimestamp();

    await user.send({ embeds: [embed] }).catch(() => {});
}

const commands = [
    new SlashCommandBuilder()
        .setName("ban")
        .setDescription("Banează un utilizator")
        .addUserOption(o => o.setName("user").setDescription("User").setRequired(true))
        .addStringOption(o => o.setName("motiv").setDescription("Motiv").setRequired(true)),

    new SlashCommandBuilder()
        .setName("unban")
        .setDescription("Debanează un user")
        .addStringOption(o => o.setName("id").setDescription("ID user").setRequired(true)),

    new SlashCommandBuilder()
        .setName("kick")
        .setDescription("Dă kick")
        .addUserOption(o => o.setName("user").setDescription("User").setRequired(true))
        .addStringOption(o => o.setName("motiv").setDescription("Motiv").setRequired(true)),

    new SlashCommandBuilder()
        .setName("timeout")
        .setDescription("Timeout")
        .addUserOption(o => o.setName("user").setDescription("User").setRequired(true))
        .addIntegerOption(o => o.setName("minute").setDescription("Minute").setRequired(true))
        .addStringOption(o => o.setName("motiv").setDescription("Motiv").setRequired(true)),

    new SlashCommandBuilder()
        .setName("untimeout")
        .setDescription("Scoate timeout")
        .addUserOption(o => o.setName("user").setDescription("User").setRequired(true)),

    new SlashCommandBuilder()
        .setName("warn")
        .setDescription("Warn")
        .addUserOption(o => o.setName("user").setDescription("User").setRequired(true))
        .addStringOption(o => o.setName("motiv").setDescription("Motiv").setRequired(true)),

    new SlashCommandBuilder()
        .setName("warnings")
        .setDescription("Vezi warnuri")
        .addUserOption(o => o.setName("user").setDescription("User").setRequired(true)),

    new SlashCommandBuilder()
        .setName("mutegruia")
        .setDescription("Voice mute toggle")
        .addUserOption(o => o.setName("user").setDescription("User").setRequired(true)),

    new SlashCommandBuilder()
        .setName("clear")
        .setDescription("Sterge mesaje")
        .addIntegerOption(o => o.setName("numar").setDescription("Numar").setRequired(true)),

    new SlashCommandBuilder()
        .setName("lock")
        .setDescription("Blocheaza canal"),

    new SlashCommandBuilder()
        .setName("unlock")
        .setDescription("Deblocheaza canal"),

    new SlashCommandBuilder()
        .setName("slowmode")
        .setDescription("Slowmode")
        .addIntegerOption(o => o.setName("secunde").setDescription("Secunde").setRequired(true))
];

const rest = new REST({ version: "10" }).setToken(process.env.TOKEN);

(async () => {
    try {
        await rest.put(
            Routes.applicationCommands(process.env.CLIENT_ID),
            { body: commands.map(c => c.toJSON()) }
        );
        console.log("Comenzi incarcate");
    } catch (error) {
        console.error(error);
    }
})();

client.once("ready", () => {
    console.log(`${client.user.tag} ONLINE`);
    console.log("G4A GUARD ACTIV");
});

client.on("interactionCreate", async interaction => {
    if (!interaction.isChatInputCommand()) return;
    if (!interaction.member) return;

    if (!isAdmin(interaction.member)) {
        return interaction.reply({
            content: "❌ Nu ai permisiunea Administrator pentru această comandă.",
            ephemeral: true
        });
    }

    const command = interaction.commandName;

    if (command === "ban") {
        await interaction.deferReply();
        const user = interaction.options.getUser("user");
        const reason = interaction.options.getString("motiv");

        const member = await interaction.guild.members.fetch(user.id).catch(() => null);

        if (!member) {
            return interaction.editReply("❌ Userul nu este pe server.");
        }

        await sendPunishmentDM(user, interaction.guild, "🔨 BAN", reason);
        
        try {
            await member.ban({ reason: reason });
            await sendLog(interaction.guild, `🔨 ${interaction.user} l-a banat pe ${user}.\nMotiv: ${reason}`);
            return interaction.editReply(`🔨 ${user} a primit ban.\nMotiv: ${reason}`);
        } catch (err) {
            return interaction.editReply("❌ Nu am putut bana acest utilizator (Rol insuficient).");
        }
    }

    if (command === "unban") {
        const id = interaction.options.getString("id");
        const reason = "Debanat de către staff";

        try {
            await interaction.guild.members.unban(id, reason);
            await sendLog(interaction.guild, `✅ Userul cu ID ${id} a fost debanat de către ${interaction.user}.`);
            return interaction.reply(`✅ Userul cu ID ${id} a fost debanat.`);
        } catch (err) {
            return interaction.reply({ content: "❌ ID invalid sau utilizatorul nu este banat.", ephemeral: true });
        }
    }

    if (command === "kick") {
        await interaction.deferReply();
        const user = interaction.options.getUser("user");
        const reason = interaction.options.getString("motiv");

        const member = await interaction.guild.members.fetch(user.id).catch(() => null);
        if (!member) return interaction.editReply("❌ Userul nu este pe server.");

        await sendPunishmentDM(user, interaction.guild, "👢 KICK", reason);

        try {
            await member.kick(reason);
            await sendLog(interaction.guild, `👢 ${interaction.user} i-a dat kick lui ${user}.\nMotiv: ${reason}`);
            return interaction.editReply(`👢 ${user} a primit kick.`);
        } catch (err) {
            return interaction.editReply("❌ Nu am putut da kick acestui utilizator.");
        }
    }

    if (command === "timeout") {
        await interaction.deferReply();
        const user = interaction.options.getUser("user");
        const minutes = interaction.options.getInteger("minute");
        const reason = interaction.options.getString("motiv");

        const member = await interaction.guild.members.fetch(user.id).catch(() => null);
        if (!member) return interaction.editReply("❌ Userul nu este pe server.");

        try {
            await member.timeout(minutes * 60 * 1000, reason);
            await sendPunishmentDM(user, interaction.guild, `⏳ TIMEOUT ${minutes} minute`, reason);
            await sendLog(interaction.guild, `⏳ ${interaction.user} i-a dat timeout lui ${user} pentru ${minutes} minute.\nMotiv: ${reason}`);
            return interaction.editReply(`⏳ ${user} a primit timeout ${minutes} minute.`);
        } catch (err) {
            return interaction.editReply("❌ Nu am putut pune timeout acestui utilizator.");
        }
    }

    if (command === "untimeout") {
        const user = interaction.options.getUser("user");
        const member = await interaction.guild.members.fetch(user.id).catch(() => null);
        if (!member) return interaction.reply({ content: "❌ Userul nu este pe server.", ephemeral: true });

        try {
            await member.timeout(null);
            await sendLog(interaction.guild, `✅ ${interaction.user} a scos timeout-ul lui ${user}.`);
            return interaction.reply(`✅ Timeout scos pentru ${user}.`);
        } catch (err) {
            return interaction.reply({ content: "❌ Nu am putut scoate timeout-ul.", ephemeral: true });
        }
    }

    if (command === "warn") {
        const user = interaction.options.getUser("user");
        const reason = interaction.options.getString("motiv");

        if (!warns[user.id]) warns[user.id] = [];

        warns[user.id].push({
            reason: reason,
            date: new Date().toLocaleString("ro-RO")
        });
        save();

        await sendPunishmentDM(user, interaction.guild, "⚠️ WARN", reason);
        await sendLog(interaction.guild, `⚠️ ${interaction.user} i-a dat warn lui ${user}.\nMotiv: ${reason}`);

        return interaction.reply(`⚠️ ${user} a primit warn.`);
    }

    if (command === "warnings") {
        const user = interaction.options.getUser("user");
        let data = warns[user.id];

        if (!data || data.length === 0) {
            return interaction.reply(`✅ ${user} nu are warn-uri.`);
        }

        let text = data.map((x, i) => `${i + 1}. ${x.reason} - ${x.date}`).join("\n");

        const embed = new EmbedBuilder()
            .setColor("Orange")
            .setTitle(`⚠️ Warn-uri ${user.username}`)
            .setDescription(text);

        return interaction.reply({ embeds: [embed] });
    }

    if (command === "mutegruia") {
        const user = interaction.options.getUser("user");

        if (voiceMute.includes(user.id)) {
            voiceMute = voiceMute.filter(x => x !== user.id);
            save();
            await sendLog(interaction.guild, `🔊 ${interaction.user} i-a permis iar lui ${user} accesul pe voice.`);
            return interaction.reply(`🔊 ${user} poate intra iar pe voice.`);
        }

        voiceMute.push(user.id);
        save();

        const member = await interaction.guild.members.fetch(user.id).catch(() => null);
        if (member && member.voice.channelId) {
            await member.voice.disconnect().catch(() => {});
        }

        await sendLog(interaction.guild, `🔇 ${interaction.user} i-a blocat accesul voice lui ${user}.`);
        return interaction.reply(`🔇 ${user} nu mai poate intra pe voice.`);
    }

    if (command === "clear") {
        const amount = interaction.options.getInteger("numar");
        
        if (amount < 1 || amount > 100) {
            return interaction.reply({ content: "❌ Poti sterge intre 1 si 100 de mesaje.", ephemeral: true });
        }

        await interaction.channel.bulkDelete(amount, true).catch(() => {});
        await sendLog(interaction.guild, `🧹 ${interaction.user} a sters ${amount} mesaje pe canalul ${interaction.channel}.`);

        return interaction.reply({
            content: `🧹 Au fost șterse ${amount} mesaje.`,
            ephemeral: true
        });
    }

    if (command === "lock") {
        await interaction.channel.permissionOverwrites.edit(interaction.guild.roles.everyone, {
            SendMessages: false
        });
        await sendLog(interaction.guild, `🔒 Canalul ${interaction.channel} a fost blocat de ${interaction.user}.`);
        return interaction.reply("🔒 Canal blocat.");
    }

    if (command === "unlock") {
        await interaction.channel.permissionOverwrites.edit(interaction.guild.roles.everyone, {
            SendMessages: true
        });
        await sendLog(interaction.guild, `🔓 Canalul ${interaction.channel} a fost deblocat de ${interaction.user}.`);
        return interaction.reply("🔓 Canal deblocat.");
    }

    if (command === "slowmode") {
        const sec = interaction.options.getInteger("secunde");
        await interaction.channel.setRateLimitPerUser(sec);
        await sendLog(interaction.guild, `🐌 Slowmode setat la ${sec} secunde pe canalul ${interaction.channel} de catre ${interaction.user}.`);
        return interaction.reply(`🐌 Slowmode setat la ${sec} secunde.`);
    }
});

const spamMap = new Map();
const linkRegex = /(https?:\/\/|www\.|discord\.gg\/|discord\.com\/invite\/)/i;

client.on("voiceStateUpdate", async (oldState, newState) => {
    if (!newState.channelId) return;
    if (voiceMute.includes(newState.member.id)) {
        await newState.disconnect().catch(() => {});
    }
});

client.on("messageCreate", async message => {
    if (!message.guild || message.author.bot) return;

    const member = await message.guild.members.fetch(message.author.id).catch(() => null);
    if (!member) return;

    if (member.permissions.has(PermissionFlagsBits.Administrator)) return;

    if (linkRegex.test(message.content)) {
        await message.delete().catch(() => {});
        let user = message.author;
        let id = user.id;

        if (!warns[id]) warns[id] = [];

        let linkWarns = warns[id].filter(x => x.reason === "Link neautorizat (Sistem Automat)");

        if (linkWarns.length === 0) {
            warns[id].push({
                reason: "Link neautorizat (Sistem Automat)",
                date: new Date().toLocaleString("ro-RO")
            });
            save();

            await member.timeout(10 * 60 * 1000, "Link neautorizat");
            await sendPunishmentDM(user, message.guild, "⏳ TIMEOUT 10 MINUTE", "Trimitere link neautorizat pe server");
            await sendLog(message.guild, `🛡️ **Sistem Automat**: A aplicat timeout 10m lui ${user} pentru trimitere link.`);
        } else {
            await sendPunishmentDM(user, message.guild, "🔨 BAN AUTOMAT", "A doua abatere Anti-Link");
            await sendLog(message.guild, `🛡️ **Sistem Automat**: l-a banat pe ${user} - A doua abatere Anti-Link.`);
            await member.ban({ reason: "A doua abatere Anti-Link" }).catch(() => {});
        }
        return;
    }

    if (!spamMap.has(message.author.id)) {
        spamMap.set(message.author.id, []);
    }

    let messages = spamMap.get(message.author.id);
    messages.push(Date.now());
    messages = messages.filter(time => Date.now() - time < 5000);
    spamMap.set(message.author.id, messages);

    if (messages.length >= 6) {
        await message.delete().catch(() => {});
        await member.timeout(10 * 60 * 1000, "Spam detectat");
        await sendPunishmentDM(message.author, message.guild, "⏳ TIMEOUT 10 MINUTE", "Spam / flood detectat automat");
        await sendLog(message.guild, `🛡️ **Sistem Automat**: A aplicat timeout 10m lui ${message.author} pentru Spam.`);
        spamMap.delete(message.author.id);
    }
});

async function sendLog(guild, text) {
    let channel = guild.channels.cache.find(c => c.name === "guard-logs");
    if (!channel) return;

    const embed = new EmbedBuilder()
        .setColor("#ff0000")
        .setTitle("🛡️ G4A GUARD LOG")
        .setDescription(text)
        .setTimestamp();

    channel.send({ embeds: [embed] }).catch(() => {});
}

client.login(process.env.TOKEN);