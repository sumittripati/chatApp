const express = require('express');
const app = express();
const cors = require('cors');
const authRouter = require('./routes/authRoutes');
const Notfoun = require('./middliware/notfound');
const errorMiddleware = require('./middliware/errorMiddleware');

// Middleware setup

app.use(express.json());

// CORS setup
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true
}));

// COOP header for Google OAuth popup
app.use((req, res, next) => {
    res.setHeader('Cross-Origin-Opener-Policy', 'unsafe-none');
    next();
});

// API routes
app.use('/api', authRouter);

// Test route
app.get('/', (req, res) => {
    res.status(200).send("hello world");
});

app.use(Notfoun());
app.use(errorMiddleware);

module.exports = app;


