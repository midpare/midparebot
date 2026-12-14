import type mongoose from 'mongoose';
import { Collection, GuildMember, Snowflake } from 'discord.js';
import type { Betting } from '../features/betting/Betting.js';
import type { Interaction } from '../managers/Interaction.js';
import { CivilWar } from './games/CivilWar.js';
import { Messages } from '../language/message.js';
import type { InteractionOption } from './interactions/InteractionOptions.js';
import type { Gomoku } from '../features/gomoku/GomokuSession.js';
import type { Command } from '../managers/Command.js';
import type { Music } from '../features/music/Music.js';
import type { Interval } from '../managers/Interval.js';

export class BotRegistries {
  public readonly commands = new Collection<string, Command>();
  public readonly interactions = new Collection<string, Interaction<any, any>>();
  public readonly interactionOptions = new Collection<string, InteractionOption<any>>();
  public readonly intervals: Interval[] = [];
}

export class BotFeatureState {
  public readonly coin = new Collection<string, string>();
  public readonly betting = new Collection<Snowflake, Betting>();
  public readonly gomoku = new Collection<Snowflake, Gomoku>();
  public readonly alarmMembers = new Collection<Snowflake, GuildMember>();
  public readonly music = new Collection<Snowflake, Music>();
  public readonly civilWar = new CivilWar();
}

export class BotContext {
  public readonly registries = new BotRegistries();
  public readonly features = new BotFeatureState();
  public readonly messages = new Messages();
  public readonly models: Record<string, mongoose.Model<any, {}, {}, {}, any>> = {};
}
