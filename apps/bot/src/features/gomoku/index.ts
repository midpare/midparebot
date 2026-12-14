import { MidpareClient } from '../../structures/Client.js';
import { registerFeature } from '../registerFeature.js';

export default async function registerGomoku(client: MidpareClient): Promise<void> {
  await registerFeature(client, import.meta.url);
}
