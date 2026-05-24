import Fastify from 'fastify';
import { Pool } from 'pg';
import amqplib from 'amqplib';

const app = Fastify({ logger: true });
const db  = new Pool({ connectionString: process.env.DATABASE_URL });

let channel: amqplib.Channel;

async function connectRabbitMQ() {
  const conn = await amqplib.connect(process.env.RABBITMQ_URL || 'amqp://localhost');
  channel    = await conn.createChannel();
  await channel.assertExchange('pedidos', 'topic', { durable: true });
  app.log.info('RabbitMQ connected');
}

// Health check
app.get('/health', async () => ({ status: 'ok', service: 'pedidos' }));

// Criar pedido
app.post('/pedidos', async (req, reply) => {
  const { cliente_id, itens } = req.body as any;
  const result = await db.query(
    `INSERT INTO pedidos (cliente_id, itens, status, criado_em)
     VALUES ($1, $2, 'CRIADO', NOW()) RETURNING *`,
    [cliente_id, JSON.stringify(itens)]
  );
  const pedido = result.rows[0];

  // Publica evento PedidoCriado
  channel.publish(
    'pedidos',
    'pedido.criado',
    Buffer.from(JSON.stringify(pedido)),
    { persistent: true }
  );

  return reply.status(201).send(pedido);
});

// Consultar pedido
app.get('/pedidos/:id', async (req, reply) => {
  const { id } = req.params as any;
  const result = await db.query('SELECT * FROM pedidos WHERE id = $1', [id]);
  if (!result.rows.length) return reply.status(404).send({ error: 'Pedido não encontrado' });
  return result.rows[0];
});

const start = async () => {
  try {
    await connectRabbitMQ();
    await app.listen({ port: Number(process.env.PORT) || 3001, host: '0.0.0.0' });
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();
