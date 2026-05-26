from pydantic import BaseModel
from typing import List, Literal

class Player(BaseModel):
    x: float = 0.5
    y: float = 0.85

class GameObject(BaseModel):
    x: float
    y: float
    r: float
    vy: float
    rot: float = 0.0

class Bomb(GameObject):
    pass

class Star(GameObject):
    pass

class GameState(BaseModel):
    player: Player = Player()
    bombs: List[Bomb] = []
    stars: List[Star] = []
    score: int = 0
    lives: int = 5
    level: int = 1
    status: Literal["loading", "playing", "paused", "gameover"] = "loading"
    speed_level: int = 1
    elapsed_time: float = 0.0
    invulnerable: bool = False
