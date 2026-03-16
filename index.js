const { 
  Client, 
  GatewayIntentBits,
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require("discord.js");

const express = require("express");

const client = new Client({ intents:[GatewayIntentBits.Guilds] });

// TOKEN desde variable de entorno
const TOKEN = process.env.DISCORD_TOKEN;

// CONFIG POR SERVIDOR (guildId)
const config = {};
const projects = {};
const challenges = [
  "Haz un bot que responda hola",
  "Crea una API REST simple",
  "Haz un sistema de niveles",
  "Crea un generador de contraseñas",
  "Haz un bot de tickets"
];

// SERVER WEB para Render
const app = express();
const PORT = process.env.PORT || 3000;

app.get("/", (req,res) => res.send("Bot DevHub activo"));

app.listen(PORT, ()=>console.log(`Web service activo en puerto ${PORT}`));

// LISTA DE COMANDOS
client.once("ready", async () => {
  console.log(`Bot listo como ${client.user.tag}`);

  const commands = [
    new SlashCommandBuilder()
      .setName("setup")
      .setDescription("Configurar el bot")
      .addSubcommand(s =>
        s.setName("ideas_revision")
        .setDescription("Canal de revisión de ideas")
        .addChannelOption(o => o.setName("canal").setDescription("Canal").setRequired(true))
      )
      .addSubcommand(s =>
        s.setName("ideas_aprobadas")
        .setDescription("Canal de ideas aprobadas")
        .addChannelOption(o => o.setName("canal").setDescription("Canal").setRequired(true))
      )
      .addSubcommand(s =>
        s.setName("rol_aprobar")
        .setDescription("Rol que puede aprobar ideas")
        .addRoleOption(o => o.setName("rol").setDescription("Rol").setRequired(true))
      ),

    new SlashCommandBuilder()
      .setName("idea")
      .setDescription("Enviar una idea")
      .addStringOption(o => o.setName("idea").setDescription("Tu idea").setRequired(true)),

    new SlashCommandBuilder()
      .setName("project")
      .setDescription("Crear proyecto")
      .addStringOption(o => o.setName("nombre").setDescription("Nombre").setRequired(true))
      .addStringOption(o => o.setName("lenguaje").setDescription("Lenguaje").setRequired(true)),

    new SlashCommandBuilder()
      .setName("projects")
      .setDescription("Ver proyectos"),

    new SlashCommandBuilder()
      .setName("challenge")
      .setDescription("Reto diario de programación")
  ];

  await client.application.commands.set(commands);
});

// INTERACCIONES
client.on("interactionCreate", async interaction => {

  if(!interaction.guild) return;

  const guildId = interaction.guild.id;
  if(!config[guildId]) config[guildId] = {};

  // COMANDOS CHAT
  if(interaction.isChatInputCommand()){

    // SETUP
    if(interaction.commandName === "setup"){
      const sub = interaction.options.getSubcommand();

      if(sub === "ideas_revision"){
        const canal = interaction.options.getChannel("canal");
        config[guildId].revision = canal.id;
        return interaction.reply("Canal de revisión configurado ✅");
      }

      if(sub === "ideas_aprobadas"){
        const canal = interaction.options.getChannel("canal");
        config[guildId].aprobadas = canal.id;
        return interaction.reply("Canal de ideas aprobadas configurado ✅");
      }

      if(sub === "rol_aprobar"){
        const rol = interaction.options.getRole("rol");
        config[guildId].rol = rol.id;
        return interaction.reply("Rol de aprobación configurado ✅");
      }
    }

    // IDEA
    if(interaction.commandName === "idea"){
      const idea = interaction.options.getString("idea");
      const canalId = config[guildId].revision;
      if(!canalId) return interaction.reply("El staff debe configurar el bot primero ❌");

      const canal = client.channels.cache.get(canalId);
      const embed = new EmbedBuilder()
        .setTitle("💡 Nueva Idea")
        .setDescription(idea)
        .setFooter({text: `Por ${interaction.user.tag}`});

      const aprobar = new ButtonBuilder().setCustomId("aprobar").setLabel("Aprobar").setStyle(ButtonStyle.Success);
      const rechazar = new ButtonBuilder().setCustomId("rechazar").setLabel("Rechazar").setStyle(ButtonStyle.Danger);
      const row = new ActionRowBuilder().addComponents(aprobar,rechazar);

      canal.send({embeds:[embed],components:[row]});
      return interaction.reply({content:"Idea enviada ✅", ephemeral:true});
    }

    // PROJECT
    if(interaction.commandName === "project"){
      const nombre = interaction.options.getString("nombre");
      const lenguaje = interaction.options.getString("lenguaje");
      if(!projects[guildId]) projects[guildId] = [];
      projects[guildId].push({nombre,lenguaje,owner:interaction.user.tag});
      return interaction.reply(`Proyecto **${nombre}** creado ✅`);
    }

    // PROJECTS
    if(interaction.commandName === "projects"){
      if(!projects[guildId] || projects[guildId].length === 0) return interaction.reply("No hay proyectos ❌");
      const list = projects[guildId].map(p => `**${p.nombre}** (${p.lenguaje}) - ${p.owner}`).join("\n");
      return interaction.reply(list);
    }

    // CHALLENGE
    if(interaction.commandName === "challenge"){
      const reto = challenges[Math.floor(Math.random()*challenges.length)];
      const embed = new EmbedBuilder().setTitle("🎯 Dev Challenge").setDescription(reto);
      return interaction.reply({embeds:[embed]});
    }

  }

  // BOTONES
  if(interaction.isButton()){
    const rol = config[guildId].rol;
    if(!rol || !interaction.member.roles.cache.has(rol)){
      return interaction.reply({content:"No tienes permiso ❌", ephemeral:true});
    }

    const embed = interaction.message.embeds[0];

    if(interaction.customId === "aprobar"){
      const canal = client.channels.cache.get(config[guildId].aprobadas);
      if(canal) canal.send({embeds:[embed]});
      return interaction.update({content:"Idea aprobada ✅", embeds:[], components:[]});
    }

    if(interaction.customId === "rechazar"){
      return interaction.update({content:"Idea rechazada ❌", embeds:[], components:[]});
    }
  }

});

client.login(TOKEN);
