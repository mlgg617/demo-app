const express = require('express');
const { Pool } = require('pg');
const { createClient } = require('redis');

const app = express();
const PORT = process.env.PORT || 3000;

// Cau hinh ket noi PostgreSQL - lay tu bien moi truong
const pgPool = new Pool({
  host: process.env.DB_HOST || '192.168.136.65',
  port: process.env.DB_PORT || 5432,
  user: process.env.DB_USER || 'udb1',
  password: process.env.DB_PASSWORD || 'Aa@123',
  database: process.env.DB_NAME || 'db1',
});

// Cau hinh ket noi Redis
const redisClient = createClient({
  socket: {
    host: process.env.REDIS_HOST || '192.168.136.65',
    port: process.env.REDIS_PORT || 6379,
  },
  password: process.env.REDIS_PASSWORD || 'Aa@123',
});

redisClient.on('error', (err) => console.error('Redis Client Error', err));

// Trang chu - hien thi thong tin co ban
app.get('/', (req, res) => {
  res.send(`
    <h1>Demo App - Jenkins + K8s Lab</h1>
    <p>App dang chay tren pod: ${process.env.HOSTNAME || 'unknown'}</p>
    <ul>
      <li><a href="/health">/health</a> - kiem tra app song</li>
      <li><a href="/db-check">/db-check</a> - kiem tra ket noi PostgreSQL</li>
      <li><a href="/redis-check">/redis-check</a> - kiem tra ket noi Redis</li>
    </ul>
  `);
});

// Health check - dung cho readiness/liveness probe cua K8s
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// Kiem tra ket noi PostgreSQL
app.get('/db-check', async (req, res) => {
  try {
    const result = await pgPool.query('SELECT NOW() as current_time');
    res.json({ status: 'connected', time: result.rows[0].current_time });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// Kiem tra ket noi Redis
app.get('/redis-check', async (req, res) => {
  try {
    if (!redisClient.isOpen) {
      await redisClient.connect();
    }
    await redisClient.set('last_check', new Date().toISOString());
    const value = await redisClient.get('last_check');
    res.json({ status: 'connected', last_check: value });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Demo app dang chay tai port ${PORT}`);
});
