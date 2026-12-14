import ms from 'ms';
import { MidpareClient } from '../structures/Client.js';

export default async function (client: MidpareClient): Promise<void> {
  for (const interval of client.context.registries.intervals) {
    const run = async (): Promise<void> => {
      try {
        await interval.execute(client);
      } catch (error) {
        console.error('Failed to run interval:', error);
      }
    };

    if (interval.immediate)
      void run();
    setInterval(() => void run(), ms(interval.interval));
  }

  console.log('Successfully handled the intervals!');
}
