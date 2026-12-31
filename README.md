# Orbit · Personal task board

[![Build and test](https://github.com/VenkateshKrishnamoorthy89/Orbit_Spring-Boot-Angular/actions/workflows/build.yml/badge.svg?branch=main)](https://github.com/VenkateshKrishnamoorthy89/Orbit_Spring-Boot-Angular/actions/workflows/build.yml)

Plan work across three stages, track deadlines and see how much is finished.

**Java 21 · Spring Boot 3.5 · Spring Security · Spring Data JPA · H2 · Angular 19 · Vite**

![Orbit desktop dashboard](Orbit/preview.png)

## Features

- Task creation and editing with categories, priorities and deadlines
- Three-stage task board, overdue filters, search and progress tracking
- Spring Security authentication, CSRF protection and per-account record ownership

## Quick start

With Docker and Docker Compose installed, run from the repository root:

```sh
cd Orbit
docker compose up --build -d
docker compose logs -f app
```

After startup, open [http://localhost:8080](http://localhost:8080) and select **Explore a demo workspace**, or create a local account. Use `docker compose down` from the application directory to stop the demo while keeping the data volume.

## Architecture and testing

Spring Boot serves the built frontend and JSON API on one origin. The existing in-memory integration tests cover record operations and cross-account access. The Docker build compiles the frontend and runs Maven verification.

- [Detailed setup, API reference, native build and architecture walkthrough](Orbit/README.md)
- [Application source](Orbit/src/)
- [Frontend source](Orbit/web/)
- [Dockerfile](Orbit/Dockerfile)

This is a local portfolio demonstration, not a production deployment. Use fictional data. See the detailed guide for hosting scope and limitations.
