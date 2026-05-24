import Fastify from 'fastify';
import amqplib from 'amqplib';

const app = Fastify({ logger: true });

app.get('/health', async () => ({ status: 'ok', service: 'pagamentos' }));

async function processarPagamento(pedido: any) {
  app.log.info({ pedido_id: pedido.id }, 'Processando pagamento');
  // Integração com gateway externo (stub)
  const aprovado = Math.random() > 0.1; // 90% aprovação em sandbox
  return { pedido_id: pedido.id, aprovado, gateway_ref: `GW-${Date.now()}` };
}

async function startConsumer() {
  const conn    = await amqplib.connect(process.env.RABBITMQ_URL || 'amqp://localhost');
  const channel = await conn.createChannel();
  await channel.assertExchange('pedidos', 'topic', { durable: true });
  const q = await channel.assertQueue('pagamentos.pedido_criado', { durable: true });
  await channel.bindQueue(q.queue, 'pedidos', 'pedido.criado');

  channel.consume(q.queue, async (msg) => {
    if (!msg) return;
    const pedido = JSON.parse(msg.content.toString());
    await processarPagamento(pedido);
    channel.ack(msg);
  });
  app.log.info('Consumer pagamentos iniciado');
}

const start = async () => {
  try {
    await startConsumer();
    await app.listen({ port: Number(process.env.PORT) || 3002, host: '0.0.0.0' });
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();
