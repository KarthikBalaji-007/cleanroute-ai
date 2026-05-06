# CleanRoute AI — Master Context File

## 🔴 Instructions for AI (READ FIRST)

You are assisting in building a full-stack application called **CleanRoute AI**.

You MUST:

* Follow this document strictly
* Do NOT introduce unnecessary features
* Do NOT overengineer
* Do NOT change architecture decisions
* Build incrementally in phases
* Always prioritize simplicity and clarity

This project follows an **MVP-first, scalable-later approach**.

---

# 📌 Project Overview

CleanRoute AI is a smart urban waste management platform that enables:

* Citizens to report waste issues
* Admins to monitor and manage waste operations
* Operators to follow optimized collection routes

Core system loop:

Report → Prioritize → Route → Resolve

---

# 🎯 Core Requirements (MVP)

The system MUST support:

1. User authentication (JWT)
2. Waste issue reporting
3. Bin monitoring (simulated)
4. Admin dashboard
5. Route generation (basic algorithm)
6. Operator interface
7. Status tracking
8. Notifications (in-app)
9. Duplicate detection
10. Priority scoring

---

# ❌ Explicitly Forbidden (Do NOT implement)

* Machine Learning
* IoT hardware integration
* WebSockets (use polling)
* Mobile apps
* Advanced analytics dashboards
* Microservices architecture

---

# 🏗️ Architecture

## Type:

Modular Monolithic Architecture

## Stack:

Frontend:

* React
* Tailwind CSS
* React Router
* Axios

Backend:

* Node.js
* Express

Database:

* MongoDB (Mongoose)

Auth:

* JWT + bcrypt

Maps:

* Leaflet + OpenStreetMap

Image Upload:

* Cloudinary

Deployment:

* Frontend → Vercel
* Backend → Render

---

# 📁 Backend Structure

backend/

* controllers/
* models/
* routes/
* services/
* middleware/
* utils/
* config/

---

# 🧩 Core Modules

1. Auth Module
2. Report Module
3. Bin Module
4. Route Module
5. Notification Module

---

# 🗄️ Data Models

## User

* name
* email
* password
* role (citizen/admin/operator)
* created_at

## Report

* user_id
* location (lat, lng)
* image_url
* issue_type
* status (pending, in_progress, resolved)
* created_at
* resolved_at
* linked_bin_id
* duplicate_flag

## Bin

* location
* capacity
* fill_level
* last_collected_at
* status

## Route

* assigned_operator_id
* bin_sequence (array)
* created_at
* status

## Notification

* user_id
* message
* type
* is_read
* created_at

---

# ⚙️ Core Logic

## Priority Calculation

priority_score =

* fill_level
* report_count
* time_since_last_collection

---

## Duplicate Detection

* Reports within same location radius → mark duplicate
* Increase priority score

---

## Route Generation

* Select priority bins
* Sort by priority
* Apply nearest neighbor algorithm

---

# 🔐 Security Requirements

* Hash passwords using bcrypt
* JWT authentication required for protected routes
* Role-based access control
* Validate all API inputs
* Restrict file uploads (image only, size limit)
* Implement basic rate limiting

---

# 🔄 User Flows

## Citizen

Login → Submit Report → Track Status

## Admin

Login → Dashboard → View Reports → Generate Route

## Operator

Login → View Route → Mark Complete

---

# 📡 API Design Rules

* Use REST
* Use clear naming
* Return proper status codes
* Always validate inputs

Example:
POST /api/reports
GET /api/bins
POST /api/routes/generate

---

# 🧱 Development Phases

## Phase 1

* Database models
* Auth system

## Phase 2

* Report system
* Bin system

## Phase 3

* Route generation
* Priority logic

## Phase 4

* Frontend UI

## Phase 5

* Integration

## Phase 6

* Testing

## Phase 7

* Deployment

---

# ⚠️ Coding Rules

* Keep functions small and modular
* Separate logic into services
* Avoid hardcoding values
* Use environment variables
* Write readable, clean code

---

# 🔮 Future Scope (DO NOT IMPLEMENT NOW)

* AI prediction models
* Real-time updates (WebSockets)
* Google Maps API
* Mobile apps
* Advanced analytics
* IoT integration

---

# ✅ Final Goal

Deliver a fully working system where:

* A report can be created
* It is prioritized
* A route is generated
* An operator completes it

---

# 🔴 Final Instruction

Always build step-by-step.

Never skip phases.

Never assume features.

If unsure, ask for clarification before implementing.
