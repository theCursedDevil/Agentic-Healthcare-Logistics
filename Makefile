.PHONY: help install dev prod seed test stop clean logs

help:
	@echo "Agentic Healthcare — Available commands:"
	@echo "  make install   Install all dependencies"
	@echo "  make dev       Start all services (dev mode with hot reload)"
	@echo "  make prod      Start all services (production)"
	@echo "  make seed      Seed MongoDB with demo data"
	@echo "  make neo4j     Load Neo4j graph from Cypher"
	@echo "  make test      Run all tests"
	@echo "  make stop      Stop all containers"
	@echo "  make clean     Remove containers + volumes"
	@echo "  make logs      Tail all service logs"

install:
	@echo "Installing Node dependencies..."
	cd api-gateway      && npm install
	cd security-service && npm install
	cd frontend         && npm install
	@echo "Installing Python dependencies..."
	cd ai-service && pip install -r requirements.txt

dev:
	@cp -n .env.example .env 2>/dev/null || true
	@cp -n api-gateway/.env.example api-gateway/.env 2>/dev/null || true
	@cp -n security-service/.env.example security-service/.env 2>/dev/null || true
	@cp -n ai-service/.env.example ai-service/.env 2>/dev/null || true
	docker-compose -f docker-compose.yml -f docker-compose.dev.yml up --build

prod:
	@cp -n .env.example .env 2>/dev/null || true
	docker-compose up --build -d
	@echo "Services running:"
	@echo "  Frontend:         http://localhost:3000"
	@echo "  API Gateway:      http://localhost:5000"
	@echo "  AI Service:       http://localhost:8000"
	@echo "  Security Service: http://localhost:4000"
	@echo "  Neo4j Browser:    http://localhost:7474"
	@echo "  MongoDB:          localhost:27017"

seed:
	@echo "Seeding MongoDB with demo data..."
	cd database/mongodb/seeds && node runAllSeeds.js

neo4j:
	@echo "Loading Neo4j graph..."
	docker exec hc_neo4j cypher-shell -u neo4j -p healthcare123 	    -f /var/lib/neo4j/import/init_graph.cypher || 	cat database/neo4j/cypher/init_graph.cypher | 	docker exec -i hc_neo4j cypher-shell -u neo4j -p healthcare123

test:
	@echo "Running API Gateway tests..."
	cd api-gateway && npm test
	@echo "Running AI Service tests..."
	cd ai-service && python -m pytest tests/ -v

ngrok:
	@echo "Starting ngrok tunnels..."
	ngrok start --config ngrok.yml --all

stop:
	docker-compose down

clean:
	docker-compose down -v --remove-orphans
	@echo "All containers and volumes removed"

logs:
	docker-compose logs -f --tail=50
