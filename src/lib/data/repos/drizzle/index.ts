import type { Db } from '../../db';
import type { Repos } from '../types';
import { sessionRepository, userRepository } from './accounts';
import { packageRepository, serviceRepository } from './catalog';
import { contentRepository } from './content';
import { mediaRepository } from './media';
import { auditRepository, rateLimitRepository, ticketRepository } from './operations';
import { invoiceRepository, orderRepository, paymentRepository, quoteRepository } from './sales';

export function createDrizzleRepos(db: Db): Repos {
  return {
    content: contentRepository(db),
    media: mediaRepository(db),
    services: serviceRepository(db),
    packages: packageRepository(db),
    users: userRepository(db),
    sessions: sessionRepository(db),
    orders: orderRepository(db),
    payments: paymentRepository(db),
    invoices: invoiceRepository(db),
    tickets: ticketRepository(db),
    quotes: quoteRepository(db),
    audit: auditRepository(db),
    rateLimit: rateLimitRepository(db),
  };
}
