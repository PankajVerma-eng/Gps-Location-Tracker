# Real-time GPS Tracker & Analytics Dashboard

A full-stack real-time geolocation tracking web application. The platform provides live location sharing, interactive maps (using OpenStreetMap and Leaflet), real-time statistics dashboards, and speech-to-text capabilities. 

## Project Structure

This project is divided into two main parts:
- **frontend/ (gps-tracker)**: Angular 17 web application.
- **backend/**: Node.js/Express.js RESTful API and WebSocket server.

## Features

- **Real-time Map Integration**: Replaced Google Maps with OpenStreetMap via Leaflet.js for open-source mapping.
- **Live Location Tracking**: Uses the Browser Geolocation API and Socket.io to stream and render active user locations in real-time.
- **Dashboard & Analytics**: An interactive dashboard with real-time statistics cards and charts built using PrimeNG and Chart.js.
- **Speech-to-Text Form**: A reactive Angular form featuring live English speech recognition that transcribes audio to text in real-time.
- **Secure Backend**: Express server with MongoDB for data persistence, secured via JWT, bcrypt (password hashing), and basic security middleware (helmet, express-rate-limit).

## Technology Stack

### Frontend (`gps-tracker`)
- **Framework**: Angular 17
- **Styling & UI**: PrimeNG, PrimeFlex, Chart.js
- **Maps**: Leaflet.js
- **Real-Time Communication**: Socket.io-client
- **3D Graphics**: Three.js (for specialized visual components)

### Backend (`backend`)
- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB (via Mongoose)
- **Real-time Communication**: Socket.io
- **Security & Utilities**: JWT, bcryptjs, Helmet, Express-Rate-Limit, Morgan

## Prerequisites

- Node.js (v18 or higher recommended)
- Angular CLI (`npm install -g @angular/cli`)
- MongoDB (Running locally or a MongoDB Atlas URI)

## Installation & Setup

### 1. Clone the repository
```bash
git clone <your-repository-url>
cd <repository-directory>
```

### 2. Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file in the `backend` directory based on required variables. You will need:
   ```env
   PORT=...
   MONGODB_URI=...
   JWT_SECRET=...
   ```
4. Start the backend development server:
   ```bash
   npm run dev
   ```
   *The backend will typically run on `http://localhost:3000` or whatever port is set in your `.env`.*

### 3. Frontend Setup
1. Navigate to the frontend directory:
   ```bash
   cd ../gps-tracker
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Angular development server:
   ```bash
   npm run start
   ```
   *The Angular application will run on `http://localhost:4200` by default.*

## Usage

1. **Access the application**: Open your web browser and navigate to `http://localhost:4200`.
2. **Dashboard**: Navigate to the dashboard to see real-time analytics graphs and statistics cards.
3. **Map Tracking**: Ensure your browser has location permissions enabled to test the live tracking via OpenStreetMap.
4. **Speech-to-Text**: Test the speech recognition by finding the designated form and using your microphone to transcribe text seamlessly.

## License

ISC License (Backend) and MIT (Frontend) - Please check individual package JSON files for exact details.
