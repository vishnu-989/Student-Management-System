CREATE TABLE students (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100),
  email VARCHAR(100),
  enrolled_on DATE DEFAULT CURRENT_DATE
);
INSERT INTO students (name, email) VALUES
('Praveen', 'praveen@example.com'),
('Vishnu', 'vishnu@example.com');

SELECT * FROM students;
