CREATE TABLE courses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL
);

CREATE TABLE students (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  course_id INT NOT NULL
);

INSERT INTO courses (id, name) VALUES
  (1, 'Python Full Stack'), (2, 'Java Full Stack'), (3, 'MERN Full Stack');

INSERT INTO students (name, email, course_id) VALUES
  ('Asha', 'asha@example.com', 1), ('Ravi', 'ravi@example.com', 2);
