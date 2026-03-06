const express = require('express');
const fs = require('fs');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
app.use(cors());
app.use(bodyParser.json());

const DATA_FILE = './employees.json';

// API: Lấy danh sách nhân viên
app.get('/api/employees', (req, res) => {
    const data = fs.readFileSync(DATA_FILE);
    res.json(JSON.parse(data));
});

// API: Thêm nhân viên mới
app.post('/api/employees', (req, res) => {
    const data = JSON.parse(fs.readFileSync(DATA_FILE));
    const newEmp = req.body;
    data.push(newEmp);
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
    res.status(201).json({ message: "Thêm thành công!" });
});

app.listen(3000, () => {
    console.log("Server đang chạy tại http://localhost:3000");
});