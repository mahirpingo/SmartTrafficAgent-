"""
agent.py
Implements the Smart Traffic Light Control Agent.

Agent Type: Simple Reflex Agent (with memory for minimum green time)
─────────────────────────────────────────────────────────────────
PEAS Description:
  Performance Measure : Minimize average vehicle wait time
  Environment         : 4-way intersection with vehicle queues
  Actuators           : Traffic light signals (Green/Red per lane)
  Sensors             : Vehicle queue length for each lane
"""

from .environment import DIRECTIONS


class TrafficLightAgent:
    """
    Simple Reflex Agent that always gives green to the lane
    with the highest number of waiting vehicles.
    Includes a minimum green time to avoid rapid switching.
    """

    def __init__(self, min_green_steps=2):
        self.min_green_steps = min_green_steps  # minimum steps to hold a green
        self.current_green = "North"            # start with North
        self.steps_on_current = 0
        self.decision_log = []

    # ── Sensor / Perception ───────────────────────────────────────────
    def perceive(self, queues: dict) -> dict:
        """Read queue lengths from the environment (sensor input)."""
        return queues

    # ── Decision / Reasoning ──────────────────────────────────────────
    def decide(self, percepts: dict) -> str:
        """
        Choose which lane gets the green light.
        Rule: Give green to the busiest lane, but hold for at least
              min_green_steps before switching.
        """
        self.steps_on_current += 1

        # If we haven't held the current green long enough, keep it
        if self.steps_on_current < self.min_green_steps:
            return self.current_green

        # Otherwise, pick the lane with the most waiting cars
        busiest = max(percepts, key=lambda d: percepts[d])

        if busiest != self.current_green:
            self.current_green = busiest
            self.steps_on_current = 0

        return self.current_green

    # ── Action ────────────────────────────────────────────────────────
    def act(self, queues: dict) -> str:
        """Full agent cycle: perceive → decide → return action."""
        percepts = self.perceive(queues)
        action = self.decide(percepts)
        self.decision_log.append({
            "queues": dict(queues),
            "green": action
        })
        return action


class FixedTimerController:
    """
    Baseline: Cycles through directions with a fixed green duration.
    Represents the traditional traffic light approach.
    """

    def __init__(self, green_steps=4):
        self.green_steps = green_steps
        self.direction_index = 0
        self.steps_on_current = 0

    def act(self, queues: dict) -> str:
        self.steps_on_current += 1
        if self.steps_on_current >= self.green_steps:
            self.direction_index = (self.direction_index + 1) % len(DIRECTIONS)
            self.steps_on_current = 0
        return DIRECTIONS[self.direction_index]
