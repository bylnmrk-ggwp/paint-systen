import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import cors from 'cors';
import mysql from 'mysql2/promise';
import { fileURLToPath } from 'url';
import os from 'os';

function getLocalIP(): string {
  const interfaces = os.networkInterfaces();
  for (const iface of Object.values(interfaces)) {
    for (const info of iface ?? []) {
      if (info.family === 'IPv4' && !info.internal) return info.address;
    }
  }
  return 'localhost';
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// MariaDB connection pool — configure via environment variables
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'paint_system',
  waitForConnections: true,
  connectionLimit: 10,
});

// Initialize Database Schema
async function initDb() {
  const conn = await pool.getConnection();
  try {
    await conn.query(`
      CREATE TABLE IF NOT EXISTS painters (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        specialty VARCHAR(255)
      );
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS work_orders (
        id INT AUTO_INCREMENT PRIMARY KEY,
        car_id VARCHAR(100),
        car_name VARCHAR(255),
        car_brand VARCHAR(100),
        car_model VARCHAR(100),
        car_plate VARCHAR(50),
        car_image TEXT,
        car_arrival_date VARCHAR(100),
        description TEXT,
        status VARCHAR(50) DEFAULT 'QUEUED',
        priority TINYINT(1) DEFAULT 0,
        priority_reason TEXT,
        painter_id INT,
        painter_name VARCHAR(255),
        start_time VARCHAR(100),
        end_time VARCHAR(100),
        duration_seconds INT,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (painter_id) REFERENCES painters(id)
      );
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS work_order_labor (
        id INT AUTO_INCREMENT PRIMARY KEY,
        work_order_id INT,
        description TEXT,
        cost DECIMAL(10,2),
        FOREIGN KEY (work_order_id) REFERENCES work_orders(id)
      );
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS work_order_parts (
        id INT AUTO_INCREMENT PRIMARY KEY,
        work_order_id INT,
        part_name VARCHAR(255),
        quantity INT,
        unit_price DECIMAL(10,2),
        FOREIGN KEY (work_order_id) REFERENCES work_orders(id)
      );
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS parts_inventory (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        sku VARCHAR(100) UNIQUE,
        quantity INT DEFAULT 0,
        unit_price DECIMAL(10,2)
      );
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS payments (
        id INT AUTO_INCREMENT PRIMARY KEY,
        work_order_id INT,
        amount DECIMAL(10,2),
        payment_method VARCHAR(100),
        paid_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (work_order_id) REFERENCES work_orders(id)
      );
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS work_order_history (
        id INT AUTO_INCREMENT PRIMARY KEY,
        work_order_id INT,
        status VARCHAR(50),
        notes TEXT,
        changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (work_order_id) REFERENCES work_orders(id)
      );
    `);

    // Seed default painters if empty
    const [rows] = await conn.query('SELECT COUNT(*) as count FROM painters') as any[];
    if (rows[0].count === 0) {
      for (const name of ['Juan Dela Cruz', 'Pedro Penduko', 'Maria Clara']) {
        await conn.query('INSERT INTO painters (name, specialty) VALUES (?, ?)', [name, 'General Paint']);
      }
    }
  } finally {
    conn.release();
  }
}

async function startServer() {
  try {
    await initDb();
    console.log('Database initialized');
  } catch (err: any) {
    console.warn('DB init failed (MariaDB not available?):', err.message);
    console.warn('Server will start without DB — /api/cars will still work');
  }

  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(cors());
  app.use(express.json());

  app.use('/logo', express.static(path.join(process.cwd(), 'logo')));

  // --- API Routes ---

  // mcars.ph live inventory proxy
  const MCARS_API = 'https://admin.mcars.ph/api/inventory/get_car_data.php?token=016d689828ce07817c2ec4bd72396a9b';

  app.get('/api/cars', async (_req, res) => {
    try {
      const response = await fetch(MCARS_API);
      if (!response.ok) throw new Error(`mcars.ph responded with ${response.status}`);
      const raw = await response.json() as any[];

      const cars = raw
        .filter((c: any) => c.active === '1' && c.status === 'Available')
        .map((c: any) => {
          const arrivedRaw = c.arrived_date ?? c.created_at ?? '';
          const arrivedDate = new Date(arrivedRaw);
          return {
            id:           String(c.id),
            unit_id:      c.unit_id ?? '',
            name:         `${(c.brand ?? '').trim()} ${(c.name ?? '').trim()} ${(c.model ?? '').trim()}`.replace(/\s+/g, ' ').trim(),
            brand:        (c.brand ?? '').trim(),
            model:        (c.name ?? '').trim(),
            year:         (c.model ?? '').trim(),
            plateNo:      (c.plate_no ?? '').trim(),
            image:        c.image ?? '',
            arrivalDate:  isNaN(arrivedDate.getTime()) ? new Date().toISOString() : arrivedDate.toISOString(),
            color:        (c.color ?? '').trim(),
            mileage:      c.mileage ?? '0',
            transmission: c.transmission ?? '',
            fuel:         c.fuel ?? '',
            body:         (c.body ?? '').trim().replace(/\r\n/g, ''),
            unit_price:   c.unit_price ?? '0',
            term:         c.term ?? '',
            status:       c.status ?? 'Available',
          };
        });

      res.json(cars);
    } catch (err: any) {
      console.error('mcars.ph fetch error:', err.message);
      res.status(502).json({ error: 'Failed to fetch inventory from mcars.ph', detail: err.message });
    }
  });

  // Work Orders
  app.get('/api/jobs', async (_req, res) => {
    try {
      const [jobs] = await pool.query('SELECT * FROM work_orders ORDER BY priority DESC, created_at DESC') as any[];
      res.json(jobs);
    } catch { res.json([]); }
  });

  app.post('/api/jobs', async (req, res) => {
    try {
      const { car, description } = req.body;
      const [result] = await pool.query(
        `INSERT INTO work_orders (car_id, car_name, car_brand, car_model, car_plate, car_image, car_arrival_date, description)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [car.id, car.name, car.brand, car.model, car.plateNo, car.image, car.arrivalDate, description]
      ) as any[];

      await pool.query(
        'INSERT INTO work_order_history (work_order_id, status, notes) VALUES (?, ?, ?)',
        [result.insertId, 'QUEUED', 'Work order created']
      );

      res.json({ id: result.insertId });
    } catch (err: any) { res.status(500).json({ error: err.message }); }
  });

  app.patch('/api/jobs/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      const keys = Object.keys(updates);
      const values = Object.values(updates);

      if (keys.length === 0) return res.status(400).json({ error: 'No updates provided' });

      const setClause = keys.map(key => `${key} = ?`).join(', ');
      await pool.query(`UPDATE work_orders SET ${setClause} WHERE id = ?`, [...values, id]);

      if (updates.status) {
        await pool.query(
          'INSERT INTO work_order_history (work_order_id, status, notes) VALUES (?, ?, ?)',
          [id, updates.status, updates.notes || `Status changed to ${updates.status}`]
        );
      }

      res.json({ success: true });
    } catch (err: any) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/jobs/:id/history', async (req, res) => {
    try {
      const [history] = await pool.query(
        'SELECT * FROM work_order_history WHERE work_order_id = ? ORDER BY changed_at DESC',
        [req.params.id]
      ) as any[];
      res.json(history);
    } catch { res.json([]); }
  });

  // Painters
  app.get('/api/painters', async (_req, res) => {
    try {
      const [painters] = await pool.query('SELECT * FROM painters') as any[];
      res.json(painters);
    } catch { res.json([]); }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: {
          port: Number(process.env.HMR_PORT) || 24679,
        },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    const ip = getLocalIP();
    console.log(`Local:   http://localhost:${PORT}`);
    console.log(`Network: http://${ip}:${PORT}`);
  });
}

startServer();
