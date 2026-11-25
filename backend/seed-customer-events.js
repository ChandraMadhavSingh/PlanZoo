const mysql = require('mysql2/promise');

async function seedCustomerEvents() {
  const pool = mysql.createPool({
    host: '127.0.0.1',
    port: 3306,
    user: 'root',
    password: '',
    database: 'planzoo',
  });

  try {
    const [users] = await pool.query('SELECT id, name FROM users');
    for (const u of users) {
      const [ev] = await pool.query('SELECT id FROM events WHERE user_id = ?', [u.id]);
      if (ev.length === 0) {
        const eid = 'evt-' + u.id;
        const firstName = u.name.split(' ')[0];
        await pool.query(
          `INSERT INTO events (id, user_id, title, event_type, event_date, location, guest_count, budget, spent, remaining, pending_payments, vendors_booked, tasks_completed, total_tasks, booked_vendor_ids) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            eid,
            u.id,
            `${firstName}’s Grand Celebration & Banquet`,
            'Anniversary',
            '2026-12-10',
            'Grand Hyatt, Santacruz, Mumbai',
            150,
            450000,
            220000,
            230000,
            60000,
            3,
            7,
            10,
            JSON.stringify(['ven-1', 'ven-2']),
          ]
        );
        console.log('Seeded event for', u.id, u.name);

        // Add default tasks
        const tasks = [
          { id: `tsk-1-${u.id}`, title: 'Finalize Banquet Hall & Stage Setup', category: 'Venues', dueDate: '2026-11-20', completed: 1, cost: 150000 },
          { id: `tsk-2-${u.id}`, title: 'Book Photographer & Drone Coverage', category: 'Photography', dueDate: '2026-11-25', completed: 1, cost: 45000 },
          { id: `tsk-3-${u.id}`, title: 'Curate Buffet & Mocktail Menu', category: 'Food & Catering', dueDate: '2026-12-01', completed: 1, cost: 25000 },
          { id: `tsk-4-${u.id}`, title: 'Send Premium WhatsApp Video Invites', category: 'Invitations', dueDate: '2026-12-05', completed: 0, cost: 10000 },
        ];
        for (const t of tasks) {
          await pool.query(
            'INSERT INTO event_tasks (id, event_id, title, category, due_date, completed, cost) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [t.id, eid, t.title, t.category, t.dueDate, t.completed, t.cost]
          );
        }
      }
    }
    console.log('Successfully checked and seeded all customer events.');
  } finally {
    await pool.end();
  }
}

seedCustomerEvents().catch(console.error);
