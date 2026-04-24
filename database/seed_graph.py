#!/usr/bin/env python3
"""
Neo4j Graph Seeder
Loads the Village→Station→Hospital routing graph.

Usage:
    pip install neo4j
    python seed_graph.py
    # or with custom connection:
    NEO4J_URI=bolt://localhost:7687 NEO4J_PASSWORD=mypassword python seed_graph.py
"""
import os
import sys
from pathlib import Path

try:
    from neo4j import GraphDatabase
except ImportError:
    print("Install neo4j driver: pip install neo4j")
    sys.exit(1)

NEO4J_URI      = os.getenv("NEO4J_URI",      "bolt://localhost:7687")
NEO4J_USER     = os.getenv("NEO4J_USER",     "neo4j")
NEO4J_PASSWORD = os.getenv("NEO4J_PASSWORD", "healthcare123")

CYPHER_DIR = Path(__file__).parent / "neo4j" / "cypher"


def run_cypher_file(session, filepath: Path) -> None:
    print(f"  Loading {filepath.name}...")
    content = filepath.read_text(encoding="utf-8")

    # Split on semicolons, skip comments and empty statements
    statements = [
        stmt.strip() for stmt in content.split(";")
        if stmt.strip() and not stmt.strip().startswith("//")
    ]

    for stmt in statements:
        if stmt:
            try:
                session.run(stmt)
            except Exception as e:
                print(f"    ⚠  Warning: {e}")


def seed_graph() -> None:
    print(f"Connecting to Neo4j at {NEO4J_URI}...")
    driver = GraphDatabase.driver(NEO4J_URI, auth=(NEO4J_USER, NEO4J_PASSWORD))

    try:
        driver.verify_connectivity()
        print("✓ Neo4j connected\n")
    except Exception as e:
        print(f"✗ Cannot connect to Neo4j: {e}")
        print("  Make sure Neo4j is running: docker-compose up neo4j")
        sys.exit(1)

    cypher_files = [
        CYPHER_DIR / "init_graph.cypher",       # Nodes + relationships
        CYPHER_DIR / "routing_queries.cypher",  # Verify with sample queries
    ]

    with driver.session() as session:
        for cypher_file in cypher_files:
            if cypher_file.exists():
                run_cypher_file(session, cypher_file)
                print(f"  ✓ {cypher_file.name}")
            else:
                print(f"  ⚠  File not found: {cypher_file}")

        # Verification
        print("\nVerifying graph...")
        result = session.run("MATCH (v:Village) RETURN count(v) AS villages")
        villages = result.single()["villages"]

        result = session.run("MATCH (s:Station) RETURN count(s) AS stations")
        stations = result.single()["stations"]

        result = session.run("MATCH (h:Hospital) RETURN count(h) AS hospitals")
        hospitals = result.single()["hospitals"]

        result = session.run("MATCH ()-[r]->() RETURN count(r) AS relationships")
        rels = result.single()["relationships"]

        print(f"  Villages:      {villages}")
        print(f"  Stations:      {stations}")
        print(f"  Hospitals:     {hospitals}")
        print(f"  Relationships: {rels}")

    driver.close()
    print("\n✅ Neo4j graph seeded successfully!")
    print(f"   Browse at: http://localhost:7474")
    print(f"   Login: {NEO4J_USER} / {NEO4J_PASSWORD}")


if __name__ == "__main__":
    seed_graph()
