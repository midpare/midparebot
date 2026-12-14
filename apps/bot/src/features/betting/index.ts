import { MidpareClient } from '../../structures/Client.js';
import { registerFeature } from '../registerFeature.js';

export default async function registerBetting(client: MidpareClient): Promise<void> {
  await registerFeature(client, import.meta.url);
}
