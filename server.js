const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = 3000;
const DATA_FILE = path.join(__dirname, 'employees.json');
const RECRUIT_FILE = path.join(__dirname, 'recruitments.json');
const ATTEND_FILE = path.join(__dirname, 'attendance.json');

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

// Demo user data for simple login/role-based access
const USERS = [
  { username: 'admin', password: 'admin123', role: 'admin', displayName: 'Quản trị viên' },
  { username: 'hr', password: 'hr123', role: 'hr', displayName: 'Nhân sự' },
  { username: 'time', password: 'time123', role: 'timekeeper', displayName: 'Chấm công' }
];

function ensureFile(filePath, defaultValue = '[]') {
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, defaultValue, 'utf8');
  }
}

function readJson(filePath) {
  try {
    ensureFile(filePath, JSON.stringify([], null, 2));
    const raw = fs.readFileSync(filePath, 'utf8') || '[]';
    return JSON.parse(raw);
  } catch (err) {
    console.error('Error reading file:', filePath, err);
    return [];
  }
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function readEmployees() {
  return readJson(DATA_FILE);
}

function writeEmployees(data) {
  writeJson(DATA_FILE, data);
}

// Simple login API (demo only, no hashing/JWT)
app.post('/api/login', (req, res) => {
  const { username, password } = req.body || {};
  const user = USERS.find(u => u.username === username && u.password === password);

  if (!user) {
    return res.status(401).json({ message: 'Sai tài khoản hoặc mật khẩu.' });
  }

  // Simple token demo (do NOT use in production)
  const token = Buffer.from(`${user.username}:${user.role}`).toString('base64');
  res.json({
    token,
    username: user.username,
    role: user.role,
    displayName: user.displayName
  });
});

// Lấy danh sách nhân viên
app.get('/api/employees', (req, res) => {
  const employees = readEmployees();
  res.json(employees);
});

// Thêm nhân viên
app.post('/api/employees', (req, res) => {
  const employees = readEmployees();
  const newEmp = req.body;

  if (!newEmp || !newEmp.id || !newEmp.name || !newEmp.dept) {
    return res.status(400).json({ message: 'Thiếu thông tin nhân viên.' });
  }

  const exists = employees.find(e => e.id === newEmp.id);
  if (exists) {
    return res.status(409).json({ message: 'Mã nhân viên đã tồn tại.' });
  }

  newEmp.status = newEmp.status || 'Đang làm';
  employees.push(newEmp);
  writeEmployees(employees);
  res.status(201).json(newEmp);
});

// Cập nhật nhân viên
app.put('/api/employees/:id', (req, res) => {
  const employees = readEmployees();
  const { id } = req.params;
  const body = req.body;

  const index = employees.findIndex(e => e.id === id);
  if (index === -1) {
    return res.status(404).json({ message: 'Không tìm thấy nhân viên.' });
  }

  employees[index] = {
    ...employees[index],
    name: body.name ?? employees[index].name,
    dept: body.dept ?? employees[index].dept,
    status: body.status ?? employees[index].status,
  };

  writeEmployees(employees);
  res.json(employees[index]);
});

// Xóa nhân viên
app.delete('/api/employees/:id', (req, res) => {
  const employees = readEmployees();
  const { id } = req.params;

  const index = employees.findIndex(e => e.id === id);
  if (index === -1) {
    return res.status(404).json({ message: 'Không tìm thấy nhân viên.' });
  }

  const removed = employees.splice(index, 1)[0];
  writeEmployees(employees);
  res.json(removed);
});

// ===== Tuyển dụng (Recruitments) =====
app.get('/api/recruitments', (req, res) => {
  const data = readJson(RECRUIT_FILE);
  res.json(data);
});

app.post('/api/recruitments', (req, res) => {
  const list = readJson(RECRUIT_FILE);
  const job = req.body || {};

  if (!job || !job.title || !job.dept) {
    return res.status(400).json({ message: 'Thiếu thông tin tuyển dụng.' });
  }

  // Auto-ID nếu chưa có
  if (!job.id) {
    const next = list.length + 1;
    job.id = `JD-${String(next).padStart(3, '0')}`;
  } else if (list.find(j => j.id === job.id)) {
    return res.status(409).json({ message: 'Mã JD đã tồn tại.' });
  }

  job.status = job.status || 'Đang tuyển';
  job.headcount = Number(job.headcount || 1);
  job.level = job.level || 'Nhân viên';
  job.location = job.location || 'Hà Nội';

  list.push(job);
  writeJson(RECRUIT_FILE, list);
  res.status(201).json(job);
});

app.put('/api/recruitments/:id', (req, res) => {
  const list = readJson(RECRUIT_FILE);
  const { id } = req.params;
  const body = req.body || {};

  const index = list.findIndex(j => j.id === id);
  if (index === -1) {
    return res.status(404).json({ message: 'Không tìm thấy JD.' });
  }

  list[index] = {
    ...list[index],
    title: body.title ?? list[index].title,
    dept: body.dept ?? list[index].dept,
    status: body.status ?? list[index].status,
    headcount: body.headcount != null ? Number(body.headcount) : list[index].headcount,
    level: body.level ?? list[index].level,
    location: body.location ?? list[index].location,
    deadline: body.deadline ?? list[index].deadline,
  };

  writeJson(RECRUIT_FILE, list);
  res.json(list[index]);
});

app.delete('/api/recruitments/:id', (req, res) => {
  const list = readJson(RECRUIT_FILE);
  const { id } = req.params;
  const index = list.findIndex(j => j.id === id);
  if (index === -1) {
    return res.status(404).json({ message: 'Không tìm thấy JD.' });
  }
  const removed = list.splice(index, 1)[0];
  writeJson(RECRUIT_FILE, list);
  res.json(removed);
});

// ===== Chấm công (Attendance) =====
app.get('/api/attendance', (req, res) => {
  const rows = readJson(ATTEND_FILE);
  res.json(rows);
});

app.post('/api/attendance', (req, res) => {
  const rows = readJson(ATTEND_FILE);
  const row = req.body || {};

  if (!row.date || !row.empId) {
    return res.status(400).json({ message: 'Thiếu ngày hoặc mã nhân viên.' });
  }

  row.id = row.id || `AT-${Date.now()}`;
  rows.push(row);
  writeJson(ATTEND_FILE, rows);
  res.status(201).json(row);
});

app.put('/api/attendance/:id', (req, res) => {
  const rows = readJson(ATTEND_FILE);
  const { id } = req.params;
  const body = req.body || {};

  const index = rows.findIndex(r => r.id === id);
  if (index === -1) {
    return res.status(404).json({ message: 'Không tìm thấy bản ghi chấm công.' });
  }

  rows[index] = {
    ...rows[index],
    date: body.date ?? rows[index].date,
    empId: body.empId ?? rows[index].empId,
    empName: body.empName ?? rows[index].empName,
    checkIn: body.checkIn ?? rows[index].checkIn,
    checkOut: body.checkOut ?? rows[index].checkOut,
    status: body.status ?? rows[index].status,
    note: body.note ?? rows[index].note,
  };

  writeJson(ATTEND_FILE, rows);
  res.json(rows[index]);
});

app.delete('/api/attendance/:id', (req, res) => {
  const rows = readJson(ATTEND_FILE);
  const { id } = req.params;
  const index = rows.findIndex(r => r.id === id);
  if (index === -1) {
    return res.status(404).json({ message: 'Không tìm thấy bản ghi chấm công.' });
  }
  const removed = rows.splice(index, 1)[0];
  writeJson(ATTEND_FILE, rows);
  res.json(removed);
});

app.listen(PORT, () => {
  console.log(`HR server đang chạy tại http://localhost:${PORT}`);
});

