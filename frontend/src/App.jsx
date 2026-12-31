import React, { useState } from "react";
import axios from "axios";
import swal from "sweetalert2";
import "./App.css";

const API = "https://jwt-student-app-2-ewnp.onrender.com/api";

function App() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  
  // NEW: Store user info (includes photo)
  const [user, setUser] = useState(JSON.parse(localStorage.getItem("user")) || null);
  
  const [students, setStudents] = useState([]);
  const [name, setName] = useState("");
  const [course, setCourse] = useState("");
  const [message, setMessage] = useState("");

  // Login and receive the JWT from Express
  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post(`${API}/login`, { username, password });
      const receivedToken = response.data.token;
      
      // NEW: Create user object with a dynamic photo based on username
      const userData = {
        username: username,
        photo: `https://ui-avatars.com/api/?name=${username}&background=8b5cf6&color=fff&size=128`
      };

      localStorage.setItem("token", receivedToken);
      localStorage.setItem("user", JSON.stringify(userData));
      
      setToken(receivedToken);
      setUser(userData);
      setMessage("Login successful!");
      await fetchStudents(receivedToken);
    } catch (error) {
      setMessage(error.response?.data?.message || "Login failed");
    }
  };

  // Call a protected API with the Bearer token
  const fetchStudents = async (jwtToken = token) => {
    try {
      const response = await axios.get(`${API}/students`, {
        headers: { Authorization: `Bearer ${jwtToken}` }
      });
      setStudents(response.data.students);
    } catch (error) {
      setMessage(error.response?.data?.message || "Unable to fetch students");
    }
  };

  // Add a student
  const addStudent = async (e) => {
    e.preventDefault();
    const duplicate = students.some(
      (student) =>
        student.name.toLowerCase() === name.toLowerCase() &&
        student.course.toLowerCase() === course.toLowerCase()
    );
    if (duplicate) {
      swal.fire("Student already exists");
      return;
    }
    try {
      await axios.post(
        `${API}/students`,
        { name, course },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setName("");
      setCourse("");
      setMessage("Student added successfully!");
      await fetchStudents();
    } catch (error) {
      setMessage(error.response?.data?.message || "Unable to add student");
    }
  };

  // Delete a student
  const deleteStudent = async (id) => {
    try {
      await axios.delete(`${API}/students/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await fetchStudents();
      setMessage("Student deleted successfully!");
    } catch (error) {
      setMessage(error.response?.data?.message || "Delete failed");
    }
  };

  // Update a student
  const updateStudent = async (id, updatedName, updatedCourse) => {
    try {
      await axios.put(
        `${API}/students/${id}`,
        { name: updatedName, course: updatedCourse },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      await fetchStudents();
      setMessage("Student updated successfully!");
    } catch (error) {
      setMessage(error.response?.data?.message || "Update failed");
    }
  };

  // Logout
  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setToken("");
    setUser(null);
    setStudents([]);
    setMessage("Logged out successfully");
  };

  return (
    <div className="container">
      <h1>Secure Student Management</h1>
      {message && <p className="message">{message}</p>}

      {!token ? (
        <form onSubmit={handleLogin} className="login">
          <h2>User Login</h2>
          <input
            type="text"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button type="submit">Login</button>
        </form>
      ) : (
        <div>
          {/* NEW: Stylish Profile Header with Photo */}
          <div className="profile-header">
            <div className="profile-info">
              <img src={user?.photo} alt="Profile" className="profile-img" />
              <div>
                <h2>Welcome, {user?.username}!</h2>
                <p>Status: Authenticated</p>
              </div>
            </div>
            <button className="logout-btn" onClick={logout}>Logout</button>
          </div>

          <div className="dashboard-actions">
            <button onClick={() => fetchStudents()}>Refresh Student List</button>
          </div>

          <form onSubmit={addStudent} className="add-form">
            <h3>Add New Student</h3>
            <input
              placeholder="Student Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <input
              placeholder="Course"
              value={course}
              onChange={(e) => setCourse(e.target.value)}
              required
            />
            <button type="submit">Add Student</button>
          </form>

          <h3>Student List</h3>
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Course</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {students.map((student) => (
                <tr key={student.id}>
                  <td>{student.id}</td>
                  <td>{student.name}</td>
                  <td>{student.course}</td>
                  <td>
                    <button onClick={() => deleteStudent(student.id)}>Delete</button>
                    <button onClick={() => {
                      const newName = prompt("Enter new name", student.name);
                      const newCourse = prompt("Enter new course", student.course);
                      if(newName && newCourse) updateStudent(student.id, newName, newCourse);
                    }}>
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default App;