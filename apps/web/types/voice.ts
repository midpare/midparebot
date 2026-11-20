export type VoiceMember = {
  id: string;
  displayName: string;
  username: string;
  avatarURL: string;
  bot: boolean;
};

export type VoiceChannel = {
  id: string;
  name: string;
  members: VoiceMember[];
};