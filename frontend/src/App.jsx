import React, { useState, useEffect } from "react";
import Swal from "sweetalert2";
import axios from "axios";
import "./App.css";

const API = "https://jwt-student-app-2-ewnp.onrender.com/api";

function App() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [user , setUser] = useState(JSON.parse(localStorage.getItem("user")) || null);
  const [students, setStudents] = useState([]);
  const [name, setName] = useState("");
  const [course, setCourse] = useState("");
  const [message, setMessage] = useState("");

  // Load students automatically if token exists
  useEffect(() => {
    if (token) {
      fetchStudents(token);
    }
  }, [token]);

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post(`${API}/login`, { username, password });
      const receivedToken = response.data.token;
      
      const userData = {
        username: username,
        photo: `https://ui-avatars.com/api/?name=${username}&background=8b5cf6&color=fff&size=128`
      };

      localStorage.setItem("token", receivedToken);
      localStorage.setItem("user", JSON.stringify(userData));
      
      setToken(receivedToken);
      setUser(userData);
      setMessage("Login successful!");
    } catch (error) {
      setMessage(error.response?.data?.message || "Login failed");
    }
  };

  const fetchStudents = async (jwtToken = token) => {
    try {
      const response = await axios.get(`${API}/students`, {
        headers: { Authorization: `Bearer ${jwtToken}` }
      });
      setStudents(response.data.students || []);
    } catch (error) {
      setMessage("Unable to fetch students");
    }
  };

  const addStudent = async (e) => {
    e.preventDefault();
    const duplicate = students.some(
      (s) => s.name.toLowerCase() === name.toLowerCase() && s.course.toLowerCase() === course.toLowerCase()
    );
    if (duplicate) {
      Swal.fire("Student already exists");
      return;
    }
    try {
      await axios.post(`${API}/students`, { name, course }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setName("");
      setCourse("");
      setMessage("Student added successfully!");
      fetchStudents();
    } catch (error) {
      setMessage("Unable to add student");
    }
  };

  const deleteStudent = async (id) => {
    try {
      await axios.delete(`${API}/students/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchStudents();
      setMessage("Student deleted!");
    } catch (error) {
      setMessage("Delete failed");
    }
  };


const handleEdit = (student) => {
  const studentId = student.id || student._id;

  if (!studentId) {
    Swal.fire("Error", "Student ID is missing!", "error");
    return;
  }

  Swal.fire({
    title: "Update Student Info",
    html: `
      <div style="text-align: left;">
        <label>Name</label>
        <input id="edit-name" class="swal2-input" value="${student.name}">
        <label>Course</label>
        <input id="edit-course" class="swal2-input" value="${student.course}">
      </div>
    `,
    showCancelButton: true,
    confirmButtonText: "Save Changes",
    focusConfirm: false,
    preConfirm: () => {
      const name = document.getElementById("edit-name").value.trim();
      const course = document.getElementById("edit-course").value.trim();

      if (!name || !course) {
        Swal.showValidationMessage("Please enter both name and course");
        return false;
      }

      return { name, course };
    }
  }).then(async (result) => {
    if (result.isConfirmed) {
      try {
        const response = await axios.patch(
          `${API}/students/${studentId}`,
          result.value,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        Swal.fire("Saved!", "Student information updated.", "success");
        fetchStudents();

      } catch (error) {
        console.error("Update error:", error.response?.data || error);
        Swal.fire(
          "Error",
          error.response?.data?.message || "Update failed",
          "error"
        );
      }
    }
  });
};


  const logout = () => {
    localStorage.clear();
    setToken("");
    setUser(null);
    setStudents([]);
    setMessage("Logged out");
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
                <tr key={student.id || student._id}>
                <td>{student.id || student._id}</td>
                  <td>{student.name}</td>
                  <td>{student.course}</td>
                  <td>
                    <button onClick={() => deleteStudent(student.id)}>Delete</button>
                    <button onClick={() => handleEdit(student)}>Edit</button>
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