# 🥛 MilkRoute — Milk Delivery Management App

A complete full-stack Progressive Web App (PWA) for managing daily milk delivery operations. Built for real-world use with a local milk delivery business.

🔗 **Live Demo:** https://milkroute-seven.vercel.app

---

## 📱 What is MilkRoute?

MilkRoute is a multi-portal delivery management system that handles everything from customer subscriptions to daily delivery operations. It serves three types of users — customers, admin, and delivery helpers.

---

## ✨ Features

### 🧑‍🤝‍🧑 Customer Portal

- Signup with apartment + flat number + auto-generated MilkId
- View and manage daily milk subscription (morning & evening slots)
- Wallet system — view balance, request top-up
- Quick quantity +/- directly from home screen
- Skip tomorrow's delivery with one tap
- Vacation mode — pause deliveries for a date range
- Pause subscription indefinitely
- Cancel subscription — balance kept on hold
- Real-time chat with admin
- Post-delivery rating (👍 👎)
- Low balance smart alerts (3 levels — safe, warning, critical)
- View delivery history and monthly bill summary

### 👨‍💼 Admin Portal

- Dashboard — live stats, low balance alerts, today's revenue
- Today's orders — morning & evening tabs with one-tap delivery
- Auto wallet deduction on delivery confirmation
- Customer management — search by MilkId, name, phone
- Wallet management — top-up, sorted by urgency
- Real-time chat — separate tabs for customers and helpers
- Apartment management — add, edit, notice board per apartment
- Product & pricing management — add, enable, disable
- Subscription templates — quick-start plans for new customers
- Holiday calendar — auto-skip deliveries on holidays
- Broadcast announcements — send to all customers at once
- Monthly reports — per-customer bill, revenue summary
- Analytics dashboard — 6-month revenue chart, top products
- Delivery helpers management — limited access accounts
- Low stock warning — set daily capacity, get alerted if exceeded

### 🚴 Helper Portal

- View today's delivery list (morning/evening)
- Mark deliveries as done — auto wallet deduction
- Chat with admin directly
- Limited access — no wallet or customer data visible

---

## 🛠 Tech Stack

| Technology         | Purpose               |
| ------------------ | --------------------- |
| React + Vite       | Frontend framework    |
| Tailwind CSS       | Styling               |
| Firebase Firestore | Real-time database    |
| Firebase Auth      | Admin authentication  |
| React Router DOM   | Navigation            |
| Vercel             | Deployment            |
| PWA                | Installable on mobile |

---

## 🏗 Project Structure
