# Project Proposal

**Title:** Smart Traffic Light Control Agent

**Student:** [Your Name]  
**Date:** March 5, 2026  
**Course:** Artificial Intelligence  
**Approach:** Intelligent Agent Concept

---

## 1. Problem Statement

Urban traffic congestion causes significant time loss, fuel waste, and air pollution. Traditional traffic lights use **fixed timers** that switch signals at constant intervals regardless of how many vehicles are waiting. This is inefficient — a lane with 15 cars stuck waiting gets the same green time as an empty lane.

---

## 2. Proposed Solution

Build a **Smart Traffic Light Control Agent** that uses sensor data (vehicle queue counts) to dynamically decide which lane receives the green light at any given moment.

---

## 3. AI Approach: Intelligent Agent

This project uses the **Simple Reflex Agent** model from AI:

| PEAS | Description |
|------|-------------|
| **Performance Measure** | Minimize average vehicle wait time across all lanes |
| **Environment** | 4-way intersection with dynamic vehicle arrivals (partially observable, stochastic) |
| **Actuators** | Traffic light signals — controls which lane gets Green/Red |
| **Sensors** | Vehicle queue length sensor for each of the 4 lanes (N, S, E, W) |

**Agent Cycle:**
1. **Perceive** — Read queue length of each lane from sensors
2. **Decide** — Select the lane with the most waiting vehicles
3. **Act** — Switch green light to that lane

A **minimum green hold time** prevents the light from switching too rapidly (ensures traffic flows smoothly before switching).

---

## 4. Implementation Plan

- **Language:** Python (simulation backend) + JavaScript (visual dashboard)
- **Simulation:** 200-step Monte Carlo simulation with Poisson vehicle arrivals
- **Baseline comparison:** Agent vs fixed-timer (traditional approach)

**Expected Outcome:** The intelligent agent reduces average vehicle wait time by ≥ 20% compared to the fixed-timer baseline.

---

## 5. Technologies

- Python 3 (simulation engine, statistics)
- HTML / CSS / JavaScript (animated intersection dashboard)
- Poisson process for realistic random vehicle arrivals

---

## 6. Relevance

Traffic congestion is a real, observable problem in every city. This project directly addresses it using a core AI concept (intelligent agents) that is both academically grounded and practically impactful.
