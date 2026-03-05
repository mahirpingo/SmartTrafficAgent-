"""
environment.py
Simulates a 4-way intersection environment for the Smart Traffic Light Agent.
Each lane (North, South, East, West) has a queue of vehicles waiting.
"""

import random

DIRECTIONS = ["North", "South", "East", "West"]


class Intersection:
    """
    Represents a 4-way intersection.
    - queue: number of cars waiting per direction
    - arrival_rate: average cars arriving per time step (Poisson param)
    """

    def __init__(self, arrival_rates=None):
        if arrival_rates is None:
            # Default: random-ish traffic (cars/step) per direction
            arrival_rates = {
                "North": 2.0,
                "South": 1.5,
                "East":  3.0,
                "West":  1.0,
            }
        self.arrival_rates = arrival_rates
        self.queues = {d: 0 for d in DIRECTIONS}
        self.total_wait = {d: 0 for d in DIRECTIONS}   # cumulative wait (cars * steps)
        self.total_served = {d: 0 for d in DIRECTIONS} # total cars passed through
        self.time_step = 0

    def step(self, green_direction, green_duration=1, service_rate=3):
        """
        Advance the simulation by one step.

        Args:
            green_direction (str): Which lane currently has green light
            green_duration (int): unused here (always 1 step), present for API parity
            service_rate (int): Max cars that can pass per green step
        
        Returns:
            dict: current queue lengths
        """
        self.time_step += 1

        # --- Arrivals (Poisson process) ---
        for d in DIRECTIONS:
            arrivals = random.randint(0, int(self.arrival_rates[d] * 2))
            self.queues[d] += arrivals

        # --- Accumulate wait for all red lanes ---
        for d in DIRECTIONS:
            if d != green_direction:
                self.total_wait[d] += self.queues[d]

        # --- Service on green lane ---
        served = min(self.queues[green_direction], service_rate)
        self.queues[green_direction] -= served
        self.total_served[green_direction] += served

        return dict(self.queues)

    def get_queues(self):
        return dict(self.queues)

    def average_wait_time(self):
        """Returns overall average wait time per car across all lanes."""
        total_w = sum(self.total_wait.values())
        total_s = sum(self.total_served.values())
        if total_s == 0:
            return float('inf')
        return total_w / total_s

    def reset(self):
        self.queues = {d: 0 for d in DIRECTIONS}
        self.total_wait = {d: 0 for d in DIRECTIONS}
        self.total_served = {d: 0 for d in DIRECTIONS}
        self.time_step = 0
