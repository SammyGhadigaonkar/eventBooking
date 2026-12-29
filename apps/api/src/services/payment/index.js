import { env } from '../../config/env.js';
import { mockPaymentProvider } from './mockPaymentProvider.js';

const providers = {
  mock: mockPaymentProvider,
};

export function getPaymentProvider(name = env.PAYMENT_PROVIDER) {
  return providers[name] || mockPaymentProvider;
}
