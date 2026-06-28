# CollabFlow 🚀

A real-time collaborative workspace that enables teams to collaborate through live document editing, shared whiteboards, presence tracking, and AI-assisted productivity workflows.

## Features

* Real-time collaborative editing using Socket.IO
* Live cursor sharing & typing indicators
* Presence tracking and project-based collaboration rooms
* Shared whiteboard collaboration
* AI-powered assistance using Google Gemini API
* JWT authentication with secure Socket.IO handshakes
* Rate limiting, input validation, and centralized error handling
* Prometheus metrics and structured logging
* Dockerized deployment

## 🛠 Tech Stack

Frontend: React, Tailwind CSS, Socket.IO Client
Backend:node.js,Express.js, MongoDB, Socket.IO, JWT
AI:Google Gemini API
DevOps & Monitoring: Docker,  Winston
Testing:k6,Artillery

## 🏗 Architecture

Controllers → Services → Repositories → MongoDB
                │
                ├── Socket.IO Layer
                └── Gemini AI Service


## 📊 Performance Benchmarks

 Tests
* API Load Test  - ~99 req/sec, p95 < 10 ms         
* Auth API Test  - 3000 requests/min, 99.3% success  
* WebSocket Test - 1600+ virtual users, p95 < 0.5 ms 

## 🔒 Security Features

* JWT Authentication
* Helmet Security Middleware
* Global & Route-level Rate Limiting
* Zod Input Validation
* CORS Protection



## Testing


k6 run tests/load/health-test.js
k6 run tests/load/login-test.js

# WebSocket Testing
artillery run tests/load/socket-test.yml


## Future Improvements

* CRDT-based conflict resolution
* Role-Based Access Control (RBAC)
* Version history & snapshots
* Offline collaboration support


