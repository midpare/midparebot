import { MidpareClient } from '../../structures/Client.js';
import { registerFeature } from '../registerFeature.js';

export default async function registerSlang(client: MidpareClient): Promise<void> {
  await registerFeature(client, import.meta.url);
}
