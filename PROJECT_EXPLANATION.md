# Flashlight Pilot - Project Documentation

## Project Overview
**Flashlight Pilot** is an interactive, real-time arcade game where the player controls a spacecraft using a physical flashlight. By shining a flashlight at their webcam, the player's movements are tracked and translated into the game's movement, creating a "physical-to-digital" interactive experience.

The project is split into a **Python-based Backend** (for computer vision and game logic) and a **React-based Frontend** (for high-performance rendering and UI).

---

## How It Works (The Workflow)

1.  **Motion Tracking (Backend):** The backend uses OpenCV to capture the webcam feed. It processes each frame to find the brightest spot (the flashlight), filters out noise, and smooths the coordinates to ensure fluid movement.
2.  **Game Simulation (Backend):** A centralized `GameEngine` runs the game logic at 60 FPS. It manages the player's position, spawns obstacles (bombs), spawns rewards (stars), detects collisions, and tracks the score/lives.
3.  **Real-Time Sync (WebSockets):** The backend broadcasts the entire game state to the frontend 60 times per second using WebSockets. This ensures that the frontend always has the latest data.
4.  **Rendering (Frontend):** The frontend receives the game state and uses the HTML5 Canvas API to render the game world, player, and objects with smooth animations and visual effects.
5.  **Interactive UI:** The frontend provides a HUD (Heads-Up Display), sound effects, and overlays for Game Over, Paused, and Loading states.

---

## System Architecture

### 1. Backend (Python / FastAPI)
Located in the `/backend` directory.

-   **`main.py`**: The entry point. It initializes the FastAPI server, manages the lifecycle of the camera and game engine, and handles WebSocket connections.
-   **`tracking/camera_processor.py`**: 
    -   Captures webcam frames using `OpenCV`.
    -   Uses grayscale conversion, Gaussian blurring, and thresholding to isolate the brightest point.
    -   Implements a **Moving Average** smoothing algorithm to prevent jittery player movement.
-   **`game/game_engine.py`**:
    -   The "brain" of the game.
    -   Manages difficulty progression (leveling up).
    -   Handles collision detection between the player and game objects.
-   **`websocket/manager.py`**: Manages active WebSocket connections to broadcast data to the frontend.

### 2. Frontend (React / TypeScript / TanStack)
Located in the `/frontend` directory.

-   **`src/hooks/use-flashlight-game.ts`**: A custom hook that manages the WebSocket connection, parses incoming game state, and sends commands (restart/pause) back to the server.
-   **`src/components/game/GameCanvas.tsx`**: A high-performance component that uses the Canvas API to draw the game world. It uses `requestAnimationFrame` for buttery-smooth rendering.
-   **`src/components/game/HUD.tsx`**: Displays the score, lives, and level using modern UI components.
-   **`src/lib/sound.ts`**: Manages the audio engine, including background music that responds to game events and sound effects for hits/pickups.
-   **`src/routes/index.tsx`**: The main page that orchestrates all components and provides the "Glassmorphism" styled frame.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Backend** | Python, FastAPI, OpenCV, NumPy, Pydantic |
| **Frontend** | React 19, TypeScript, TanStack Start, Vite |
| **Styling** | Tailwind CSS 4, Framer Motion, Radix UI |
| **Communication** | WebSockets (JSON) |
| **Rendering** | HTML5 Canvas API |

---

## Getting Started

### Prerequisites
- Python 3.9+
- Node.js 18+
- A webcam

### Running the Backend
1. Navigate to `/backend`.
2. Install dependencies: `pip install -r requirements.txt`.
3. Start the server: `python -m backend.main`.

### Running the Frontend
1. Navigate to `/frontend`.
2. Install dependencies: `npm install`.
3. Start the development server: `npm run dev`.
4. Open your browser to the provided local URL (usually `http://localhost:3000`).

---

## Gameplay Mechanics
-   **Control:** Point a bright flashlight at your webcam. Move it left/right/up/down to control the ship.
-   **Stars:** Collect stars to increase your score and level up.
-   **Bombs:** Avoid bombs. Getting hit costs a life and grants temporary invulnerability.
-   **Difficulty:** As you level up, objects move faster and spawn more frequently.
