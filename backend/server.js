const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
require("dotenv").config();

const app = express();

// Middleware
app.use(cors({
    origin: [
        "http://localhost:5173",
        "https://jwt-student-app-murex.vercel.app"
    ],
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.json());

// Demo data
let users = [];

let students = [
    { id: 1, name: "Ravi", course: "Java Full Stack" },
    { id: 2, name: "Kiran", course: "ReactJS" },
    { id: 3, name: "Suresh", course: "Angular" }
];

// Initialize demo user
async function initializeUser() {
    const hashedPassword = await bcrypt.hash("admin123", 10);

    users.push({
        id: 1,
        username: "admin",
        password: hashedPassword
    });
}

const ready = initializeUser();

// Login API
app.post("/api/login", async (req, res) => {
    try {
        await ready;

        const { username, password } = req.body || {};

        const user = users.find(u => u.username === username);

        if (!user || typeof password !== "string") {
            return res.status(401).json({
                message: "Invalid username or password"
            });
        }

        const validPassword = await bcrypt.compare(
            password,
            user.password
        );

        if (!validPassword) {
            return res.status(401).json({
                message: "Invalid username or password"
            });
        }

        if (!process.env.JWT_SECRET) {
            return res.status(500).json({
                message: "JWT_SECRET is not configured"
            });
        }

        const token = jwt.sign(
            {
                id: user.id,
                username: user.username
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN || "1h"
            }
        );

        res.json({
            message: "Login successful",
            token,
            username: user.username
        });

    } catch (error) {
        console.error("Login error:", error);

        res.status(500).json({
            message: "Internal server error"
        });
    }
});

// JWT authentication middleware
function verifyToken(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            message: "Access denied. Token missing."
        });
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        req.user = decoded;
        next();

    } catch (error) {
        return res.status(403).json({
            message: "Invalid or expired token"
        });
    }
}

// GET students
app.get("/api/students", verifyToken, (req, res) => {
    res.json({
        message: "Students retrieved successfully",
        user: req.user.username,
        students: students
    });
});

// ADD student
app.post("/api/students", verifyToken, (req, res) => {
    const { name, course } = req.body || {};

    if (
        typeof name !== "string" ||
        typeof course !== "string" ||
        !name.trim() ||
        !course.trim()
    ) {
        return res.status(400).json({
            message: "Name and course are required"
        });
    }

    const newStudent = {
        id: Date.now(),
        name: name.trim(),
        course: course.trim()
    };

    students.push(newStudent);

    res.status(201).json({
        message: "Student added successfully",
        student: newStudent
    });
});

// DELETE student
app.delete("/api/students/:id", verifyToken, (req, res) => {
    const id = Number(req.params.id);

    const initialLength = students.length;

    students = students.filter(s => s.id !== id);

    if (students.length === initialLength) {
        return res.status(404).json({
            message: "Student not found"
        });
    }

    res.json({
        message: "Student deleted successfully"
    });
});

app.patch("/api/students/:id", verifyToken, (req, res) => {
    const id = Number(req.params.id);
    const { name, course } = req.body || {};

    const student = students.find(s => s.id === id);   

    if (!student) {
        return res.status(404).json({
            message: "Student not found"
        });
    }

    if (name !== undefined) {
        const trimmedName = name.trim();
        if (trimmedName === "") {
            return res.status(400).json({ message: "Name cannot be empty" });
        }
        student.name = trimmedName;
    }


    if (course !== undefined) {
        const trimmedCourse = course.trim();
        if (trimmedCourse === "") {
            return res.status(400).json({ message: "Course cannot be empty" });
        }
        student.course = trimmedCourse;
    }
    return res.status(200).json({
        message: "Student updated successfully",
        student: student
    });
});


// Health check
app.get("/api/health", (req, res) => {
    res.json({
        message: "Backend is running"
    });
});

// Local server
const PORT = process.env.PORT || 5000;

if (require.main === module) {
    ready.then(() => {
        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    }).catch(console.error);
}

// Export for Vercel
module.exports = app;