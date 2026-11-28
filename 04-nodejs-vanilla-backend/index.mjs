import http from 'node:http';

const PORT = Number(process.env.PORT) || 3000;

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host ?? 'localhost'}`);

  const technologies = [
    { id: 1, name: 'JavaScript', category: 'language' },
    { id: 2, name: 'TypeScript', category: 'language' },
    { id: 3, name: 'Node.js', category: 'runtime' },
    { id: 4, name: 'HTTP', category: 'protocol' },
    { id: 5, name: 'PostgreSQL', category: 'database' },
    { id: 6, name: 'Docker', category: 'devops' },
    { id: 7, name: 'React', category: 'frontend' },
  ];

  const schedule = [
    { id: 1, date: '2026-12-01', topic: 'JavaScript: замыкания и this' },
    { id: 2, date: '2026-12-03', topic: 'Node.js: модуль http' },
    { id: 3, date: '2026-12-05', topic: 'HTTP: методы и статус-коды' },
    { id: 4, date: '2026-12-08', topic: 'TypeScript: базовые типы' },
    { id: 5, date: '2026-12-10', topic: 'PostgreSQL: SELECT и JOIN' },
    { id: 6, date: '2026-12-15', topic: 'Docker: образы и контейнеры' },
    { id: 7, date: '2026-12-20', topic: 'React: компоненты и состояние' },
  ];

  if (req.method !== 'GET') {
    res.writeHead(405, { 'Content-Type': 'application/json; charset=utf-8', Allow: 'GET' });
    res.end(JSON.stringify({ error: 'Method Not Allowed' }));
    return;
  }

  if (url.pathname === '/echo') {
    const value = url.searchParams.get('value');

    if (value === null) {
      res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: 'Query parameter "value" is required' }));
      return;
    }

    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ value }));
    return;
  }

  if (url.pathname === '/technologies') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(technologies));
    return;
  }

  if (url.pathname === '/schedule') {
    const from = url.searchParams.get('from');
    const to = url.searchParams.get('to');
    const datePattern = /^\d{4}-\d{2}-\d{2}$/;

    if (from !== null && (!datePattern.test(from) || Number.isNaN(Date.parse(from)))) {
      res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: 'Query parameter "from" must be a date in YYYY-MM-DD format' }));
      return;
    }

    if (to !== null && (!datePattern.test(to) || Number.isNaN(Date.parse(to)))) {
      res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: 'Query parameter "to" must be a date in YYYY-MM-DD format' }));
      return;
    }

    if (from !== null && to !== null && from > to) {
      res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: '"from" must not be later than "to"' }));
      return;
    }

    // Даты в формате YYYY-MM-DD можно сравнивать как строки
    const filtered = schedule.filter(
      (item) => (from === null || item.date >= from) && (to === null || item.date <= to),
    );

    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(filtered));
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify({ error: 'Not Found' }));
});

server.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
