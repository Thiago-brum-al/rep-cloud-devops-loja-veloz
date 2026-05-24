import Fastify from 'fastify';
import { Pool } from 'pg';
import amqplib from 'amqplib';

const app = Fastify({ logger: true });
const db  = new Pool({ connectionString: process.env.DATABASE_URL });

app.get('/health', async () => ({ status: 'ok', service: 'estoque' }));

app.get('/estoque/:sku', async (req, reply) => {
  const { sku } = req.params as any;
  const res = await db.query('SELECT * FROM estoque WHERE sku = $1', [sku]);
  if (!res.rows.length) return reply.status(404).send({ error: 'SKU não encontrado' });
  return res.rows[0];
});

async function reservarEstoque(pedido: any) {
  for (const item of pedido.itens) {
    await db.query(
      'UPDATE estoque SET quantidade = quantidade - $1 WHERE sku = $2 AND quantidade >= $1',
      [item.quantidade, item.sku]
    );
  }
  app.log.info({ pedido_id: pedido.id }, 'Estoque reservado');
}

async function startConsumer() {
  const conn    = await amqplib.connect(process.env.RABBITMQ_URL || 'amqp://localhost');
  const channel = await conn.createChannel();
  await channel.assertExchange('pedidos', 'topic', { durable: true });
  const q = await channel.assertQueue('estoque.pedido_criado', { durable: true });
  await channel.bindQueue(q.queue, 'pedidos', 'pedido.criado');
  channel.consume(q.queue, async (msg) => {
    if (!msg) return;
    const pedido = JSON.parse(msg.content.toString());
    await reservarEstoque(pedido);
    channel.ack(msg);
  });
}

const start = async () => {
  try {
    await startConsumer();
    await app.listen({ port: Number(process.env.PORT) || 3003, host: '0.0.0.0' });
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();
