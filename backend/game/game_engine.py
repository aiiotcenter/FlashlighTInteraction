import asyncio
import random
import time
from typing import Optional
from ..models.game_state import GameState, Player, Bomb, Star
from ..websocket.manager import WebSocketManager

class GameEngine:
    def __init__(self, ws_manager: WebSocketManager):
        self.ws_manager = ws_manager
        self.state = GameState()
        self.is_running = False
        self.loop_task: Optional[asyncio.Task] = None
        
        # Timing
        self.last_tick = time.time()
        self.spawn_timer = 0.0
        self.star_timer = 0.0
        
        # Constants
        self.TICK_RATE = 1/60.0  # 60 FPS
        self.INVULN_TIME = 1.5
        self.invuln_timer = 0.0

    def start_game_loop(self):
        if self.is_running:
            return
        self.is_running = True
        self.state.status = "playing"
        self.loop_task = asyncio.create_task(self.game_loop())
        print("Game Engine: Loop started.")

    def stop_game_loop(self):
        self.is_running = False
        if self.loop_task:
            self.loop_task.cancel()
            self.loop_task = None
        print("Game Engine: Loop stopped.")

    async def game_loop(self):
        self.last_tick = time.time()
        while self.is_running:
            now = time.time()
            dt = now - self.last_tick
            self.last_tick = now

            if self.state.status == "playing":
                await self.update(dt)
            
            # Broadcast state
            # Using model_dump() for Pydantic v2 if available, else dict()
            state_dict = self.state.model_dump() if hasattr(self.state, "model_dump") else self.state.dict()
            await self.ws_manager.broadcast(state_dict)
            
            # Control FPS
            await asyncio.sleep(self.TICK_RATE)

    async def update(self, dt: float):
        self.state.elapsed_time += dt
        
        # Difficulty Progression
        # Every 20 seconds, increase level
        new_level = 1 + int(self.state.elapsed_time / 20)
        if new_level != self.state.level:
            self.state.level = new_level
            self.state.speed_level = new_level
            print(f"Level Up! Level: {self.state.level}")
        
        # Calculate spawn rates and speeds based on level
        bomb_spawn_rate = max(0.4, 1.2 - (self.state.level * 0.1))
        star_spawn_rate = 2.0
        
        # Update Bombs
        self.spawn_timer += dt
        if self.spawn_timer > bomb_spawn_rate:
            self.spawn_timer = 0
            self.spawn_bomb()

        for bomb in self.state.bombs[:]:
            bomb.y += bomb.vy * dt
            bomb.rot += dt * 2
            if bomb.y > 1.1:
                self.state.bombs.remove(bomb)
            
            # Collision Detection
            if self.state.status == "playing" and self.invuln_timer <= 0:
                if self.check_collision(self.state.player, bomb):
                    self.handle_bomb_hit(bomb)

        # Update Stars
        self.star_timer += dt
        if self.star_timer > star_spawn_rate:
            self.star_timer = 0
            self.spawn_star()

        for star in self.state.stars[:]:
            star.y += star.vy * dt
            star.rot += dt * 3
            if star.y > 1.1:
                self.state.stars.remove(star)
            
            # Collection Detection
            if self.state.status == "playing":
                if self.check_collision(self.state.player, star):
                    self.handle_star_pickup(star)

        if self.invuln_timer > 0:
            self.invuln_timer -= dt
            self.state.invulnerable = True
        else:
            self.state.invulnerable = False

    def spawn_bomb(self):
        # r is radius in normalized coordinates
        r = 0.03 + random.random() * 0.02
        bomb = Bomb(
            x=random.random() * 0.9 + 0.05,
            y=-r - 0.05,
            r=r,
            vy=0.25 + (self.state.level * 0.05) + random.random() * 0.1,
            rot=random.random() * 6.28
        )
        self.state.bombs.append(bomb)

    def spawn_star(self):
        r = 0.025
        star = Star(
            x=random.random() * 0.9 + 0.05,
            y=-r - 0.05,
            r=r,
            vy=0.2 + random.random() * 0.05,
            rot=random.random() * 6.28
        )
        self.state.stars.append(star)

    def check_collision(self, player: Player, obj: Bomb | Star) -> bool:
        # Simple circle collision in normalized space
        # Player size is approx 0.05 in normalized space
        player_r = 0.04 
        dist = ((player.x - obj.x)**2 + (player.y - obj.y)**2)**0.5
        return dist < (obj.r + player_r)

    def handle_bomb_hit(self, bomb: Bomb):
        if bomb in self.state.bombs:
            self.state.bombs.remove(bomb)
        self.state.lives -= 1
        self.invuln_timer = self.INVULN_TIME
        print(f"Hit by bomb! Lives left: {self.state.lives}")
        if self.state.lives <= 0:
            self.state.status = "gameover"
            print("Game Over!")

    def handle_star_pickup(self, star: Star):
        if star in self.state.stars:
            self.state.stars.remove(star)
        self.state.score += 100 * self.state.level
        # print(f"Star collected! Score: {self.state.score}")

    def update_player_position(self, x: float, y: float):
        self.state.player.x = x
        self.state.player.y = y

    def pause_game(self):
        if self.state.status == "playing":
            self.state.status = "paused"
            print("Game Paused")

    def resume_game(self):
        if self.state.status == "paused":
            self.state.status = "playing"
            self.last_tick = time.time()
            print("Game Resumed")

    def restart_game(self):
        print("Restarting Game...")
        self.state = GameState()
        self.state.status = "playing"
        self.last_tick = time.time()
        self.spawn_timer = 0
        self.star_timer = 0
        self.invuln_timer = 0
