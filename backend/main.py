import asyncio
from contextlib import asynccontextmanager
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
import uvicorn

from .websocket.manager import WebSocketManager
from .tracking.camera_processor import CameraProcessor
from .game.game_engine import GameEngine
from .config import settings

# Initialize core components
ws_manager = WebSocketManager()
game_engine = GameEngine(ws_manager=ws_manager)
camera_processor = CameraProcessor(webcam_index=settings.WEBCAM_INDEX, game_engine=game_engine)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    print("Starting Flashlight Pilot Backend...")
    game_engine.start_game_loop()
    await camera_processor.start_processing()
    yield
    # Shutdown
    print("Shutting down Flashlight Pilot Backend...")
    camera_processor.stop_processing()
    game_engine.stop_game_loop()
    await ws_manager.disconnect_all()

app = FastAPI(lifespan=lifespan)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify actual origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/healthz")
async def health_check():
    return {"status": "ok", "game_status": game_engine.state.status}

@app.websocket("/ws/game")
async def websocket_endpoint(websocket: WebSocket):
    await ws_manager.connect(websocket)
    try:
        while True:
            # Receive commands from frontend
            data = await websocket.receive_json()
            command = data.get("command")
            
            if command == "pause":
                game_engine.pause_game()
            elif command == "resume":
                game_engine.resume_game()
            elif command == "restart":
                game_engine.restart_game()
                
    except WebSocketDisconnect:
        await ws_manager.disconnect(websocket)
    except Exception as e:
        print(f"WebSocket error: {e}")
        await ws_manager.disconnect(websocket)

@app.get("/")
def read_root():
    return {"message": "Flashlight Pilot Backend is running"}

if __name__ == "__main__":
    uvicorn.run("backend.main:app", host="0.0.0.0", port=settings.WEBSOCKET_PORT, reload=settings.DEBUG)
