# WebSocket Manager to handle connections and broadcasting

from fastapi import WebSocket
from typing import Dict
import json

class WebSocketManager:
    def __init__(self):
        self.active_connections: Dict[str, WebSocket] = {}

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        connection_id = str(id(websocket))
        self.active_connections[connection_id] = websocket
        print(f"Client connected: {connection_id}")

    async def disconnect(self, websocket: WebSocket):
        connection_id = str(id(websocket))
        if connection_id in self.active_connections:
            del self.active_connections[connection_id]
            print(f"Client disconnected: {connection_id}")

    async def broadcast(self, message: dict):
        """Send a JSON message to all connected clients."""
        # Use a list of items to avoid "dictionary changed size during iteration"
        # although items() in Python 3.7+ is a view, it's safer to copy if we expect concurrency.
        for connection_id, websocket in list(self.active_connections.items()):
            try:
                await websocket.send_json(message)
            except Exception:
                # Silently handle disconnects during broadcast
                # The websocket_endpoint will handle the official disconnect
                pass

    async def disconnect_all(self):
        for connection_id in list(self.active_connections.keys()):
            websocket = self.active_connections[connection_id]
            try:
                await websocket.close()
            except:
                pass
            if connection_id in self.active_connections:
                del self.active_connections[connection_id]
