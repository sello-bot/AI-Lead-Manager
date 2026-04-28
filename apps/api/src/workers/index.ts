// apps/api/src/workers/index.ts

import { leadEnrichmentWorker } from './lead-enrichment.worker';
import { notificationWorker } from './notification.worker';
import { logger } from '../utils/logger';

async function startWorkers() {
  try {
    logger.info('🚀 Starting background workers...');

    // Workers are already started when imported
    logger.info('✅ Lead enrichment worker started');
    logger.info('✅ Notification worker started');

    // Graceful shutdown
    process.on('SIGTERM', async () => {
      logger.info('SIGTERM received, closing workers...');
      await leadEnrichmentWorker.close();
      await notificationWorker.close();
      process.exit(0);
    });

    process.on('SIGINT', async () => {
      logger.info('SIGINT received, closing workers...');
      await leadEnrichmentWorker.close();
      await notificationWorker.close();
      process.exit(0);
    });
  } catch (error) {
    logger.error('Failed to start workers:', error);
    process.exit(1);
  }
}

startWorkers();