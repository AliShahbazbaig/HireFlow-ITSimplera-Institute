const { io } = require('socket.io-client');

// Paste a valid JWT access token here (get one from POST /auth/login)
const TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOjcsImVtYWlsIjoiZW1wbG95ZWVAdGVzdC5jb20iLCJyb2xlIjoiRU1QTE9ZRUUiLCJpYXQiOjE3ODQzMjYyMDYsImV4cCI6MTc4NDQxMjYwNn0.8UR6VxxHXx5P3-tzY3a73ftiabVJjK1Pxhd-APVpThU';

const socket = io('http://localhost:3000/notifications', {
  auth: { token: TOKEN },
});

socket.on('connect', () => {
  console.log('Connected! Socket ID:', socket.id);
});

socket.on('notification', (data) => {
  console.log('Notification received:', data);
});

socket.on('disconnect', () => {
  console.log('Disconnected from server');
});

socket.on('connect_error', (err) => {
  console.log('Connection error:', err.message);
});