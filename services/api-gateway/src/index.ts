import Fastify from 'fastify';
import { createProxyMiddleware } from 'http-proxy-middleware';

const app = Fastify({ logger: true });

const PEDIDOS_URL    = process.env.PEDIDOS_URL    || 'http://pedidos:3001';
const PAGAMENTOS_URL = process.env.PAGAMENTOS_URL || 'http://pagamentos:3002';
const ESTOQUE_URL    = process.env.ESTOQUE_URL    || 'http://estoque:3003';

// Health check
app.get('/health', async () => ({ status: 'ok', service: 'api-gateway' }));

// Rotas de proxy
const routes: Record<string, string> = {
  '/pedidos':    PEDIDOS_URL,
  '/pagamentos': PAGAMENTOS_URL,
  '/estoque':    ESTOQUE_URL,
};

// Inicia servidor
const start = async () => {
  try {
    await app.listen({ port: Number(process.env.PORT) || 3000, host: '0.0.0.0' });
    app.log.info(`API Gateway running. Proxying: ${JSON.stringify(routes)}`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();
