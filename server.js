// Import required modules
const express = require("express");
const { Pool } = require("pg");

// Create Express app
const app = express();
const PORT = 18301;

// Middleware to parse JSON request bodies
app.use(express.json());

// Supabase connection setup
const pool = new Pool({
  user: "postgres", // Supabase default user
  host: "db.dgvrrrfihtzrgagntntu.supabase.co", // Supabase host (no https://)
  database: "postgres", // Supabase default database name
  password: "YOUR_SUPABASE_PASSWORD",// <-- your Supabase password
  port: 5432, // Supabase uses the same port
  ssl: { rejectUnauthorized: false } // required for Supabase
});

// Test route to check connection
app.get("/", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");
    res.send(`✅ Connected to Supabase! Server time: ${result.rows[0].now}`);
  } catch (err) {
    console.error(err);
    res.status(500).send("❌ Supabase connection failed");
  }
});

// Route to fetch all students
app.get("/students", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM students");
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).send("Error fetching students");
  }
});

// Route to add a new student
app.post("/add-student", async (req, res) => {
  const { name, age, grade } = req.body;
  try {
    const result = await pool.query(
      "INSERT INTO students (name, age, grade) VALUES ($1, $2, $3) RETURNING *",
      [name, age, grade]
    );
    res.json({ message: "✅ Student added successfully", student: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).send("Error adding student");
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
