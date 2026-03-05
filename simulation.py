"""
simulation.py
Runs the Smart Traffic Light Agent simulation and compares it to a
Fixed-Timer baseline. Prints a detailed results report.

Usage:
    python simulation.py
"""

import random
import sys
import os

# Allow running directly
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from traffic_agent.environment import Intersection, DIRECTIONS
from traffic_agent.agent import TrafficLightAgent, FixedTimerController

SEED = 42
STEPS = 200  # simulation time steps


def run_simulation(controller, steps=STEPS, seed=SEED):
    """
    Run a simulation with the given controller.
    Returns the Intersection object with collected statistics.
    """
    random.seed(seed)
    env = Intersection(arrival_rates={
        "North": 2.0,
        "South": 1.5,
        "East":  3.0,
        "West":  1.0,
    })

    for _ in range(steps):
        queues = env.get_queues()
        green = controller.act(queues)
        env.step(green)

    return env


def print_report(label, env):
    print(f"\n{'='*50}")
    print(f"  {label}")
    print(f"{'='*50}")
    print(f"  Steps simulated  : {env.time_step}")
    print(f"  Total cars served: {sum(env.total_served.values())}")
    print(f"  Avg wait time    : {env.average_wait_time():.2f} car-steps/car")
    print(f"\n  Final queue lengths:")
    for d in DIRECTIONS:
        bar = '#' * min(env.queues[d], 30)
        print(f"    {d:6s}: {env.queues[d]:3d} cars  [{bar}]")


def main():
    print("\n[*] Smart Traffic Light Agent - Simulation Report")
    print("-" * 50)

    # --- Run Agent simulation ---
    agent = TrafficLightAgent(min_green_steps=2)
    agent_env = run_simulation(agent)

    # --- Run Fixed Timer simulation (same seed, same traffic) ---
    fixed = FixedTimerController(green_steps=4)
    fixed_env = run_simulation(fixed)

    # --- Print reports ---
    print_report("INTELLIGENT AGENT (Dynamic Control)", agent_env)
    print_report("FIXED TIMER BASELINE (Traditional)", fixed_env)

    # --- Comparison ---
    agent_wait = agent_env.average_wait_time()
    fixed_wait = fixed_env.average_wait_time()
    improvement = ((fixed_wait - agent_wait) / fixed_wait) * 100 if fixed_wait > 0 else 0

    print(f"\n{'='*50}")
    print(f"  COMPARISON SUMMARY")
    print(f"{'='*50}")
    print(f"  Agent avg wait   : {agent_wait:.2f}")
    print(f"  Fixed avg wait   : {fixed_wait:.2f}")
    if improvement > 0:
        print(f"  [OK] Agent is {improvement:.1f}% MORE EFFICIENT than fixed timer!")
    else:
        print(f"  [!] Fixed timer was {-improvement:.1f}% better in this run.")
    print()


if __name__ == "__main__":
    main()
