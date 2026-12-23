# Orbit · Personal task board

Plan work across three stages, track deadlines and see how much is finished.

**Java 21 · Spring Boot 3.5 · Spring Security · Spring Data JPA · H2 · Angular 19 · Vite**

![Orbit desktop dashboard](preview.png)

## Try the app

Start Docker Desktop in Linux container mode. Open PowerShell or a terminal in the extracted folder containing `compose.yaml`. Internet access is needed for the initial build.

```sh
docker compose up --build -d
docker compose logs -f app
```

Once the log says "Started Application", press Ctrl+C to leave the log stream. Visit [localhost:8080](http://localhost:8080) and choose **Explore a demo workspace**. Each demo creates a separate account with random credentials. Signing out ends your access to it. To return later, use **Create account** with a username of 3–40 letters, digits, underscores or hyphens and a password of 8–64 characters (maximum 72 UTF-8 bytes). A regular account starts empty.

1. Click **due today or overdue** to isolate unfinished work that needs attention. Switch back to all tasks.
2. Add a task with a new category, deadline, priority and notes. Select a title to edit or delete the task.
3. Click **Start** then **Finish** and watch the progress bar. Reopen the task to reverse completion.
4. Search titles or filter by category. The count on each column reflects its visible cards. Board progress always covers all tasks.

Stop with `docker compose down`. The named volume retains records. Avoid `down -v` unless you intend to erase them. If the port is occupied change only the first 8080 in the port mapping and use that port in the browser.

## Build without Docker

Install JDK 21, Maven 3.9 and Node.js 22 with npm. Run these commands from the project root. The static directory is reserved for generated files.

### Windows PowerShell

```powershell
Set-Location web
npm.cmd ci
npm.cmd run build
Set-Location ..
New-Item -Force -ItemType Directory src/main/resources/static
Copy-Item -Recurse -Force web/dist/* src/main/resources/static/
mvn clean verify
java -jar target/Orbit-1.0.0.jar
```

### macOS or Linux

```sh
(cd web && npm ci && npm run build)
mkdir -p src/main/resources/static
cp -R web/dist/. src/main/resources/static/
mvn clean verify
java -jar target/Orbit-1.0.0.jar
```

Visit the same URL. Ctrl+C stops the process. Native runs store data in `./data`, separately from Docker. Repeat the build after frontend changes. An empty home page or 404 usually means the frontend files were missing when Maven packaged the JAR.

## Architecture and interview walkthrough

Spring Boot serves the built frontend and JSON API on one origin. The browser uses an HTTP-only session cookie. The session endpoint supplies a CSRF token for writes. Registration stores BCrypt password hashes. The server derives ownership from the authenticated principal and queries by both record ID and username. A missing or foreign record returns 404. Distinct cookie names allow both portfolio projects to run on localhost.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | /api/session | Current username and CSRF token |
| POST | /api/register | Register from JSON |
| POST | /login, /logout | Form login and session logout |
| GET, POST | /api/items | List or create tasks |
| PUT, DELETE | /api/items/{id} | Replace editable fields or delete |


The standalone Angular component uses template-driven forms and derives visible cards from one task list. Categories are reusable text labels. The Vite build uses the Angular runtime compiler for simplicity, which increases the JS bundle. An Angular CLI ahead-of-time build would reduce that cost.

Run `mvn test` for the in-memory integration test covering create, update, delete and cross-account access. GitHub Actions builds the Docker image on pushes and pull requests, including frontend compilation and Maven verification. For a GitHub portfolio, publish this directory as its own repository, keeping the screenshot and hidden workflow folder. Exclude generated files and personal data using the included .gitignore.

## Hosting scope

This is a single-instance portfolio demo. Reminders appear inside the app based on the browser date. Refresh after midnight. There is no background delivery or email. Use fictional data. For a private server, install Docker with Compose, copy the source folder, run the same Compose commands and proxy HTTPS to 127.0.0.1:8080. Keep the data volume writable by UID 10001. Before public deployment, review dependency updates, enforce secure cookies, rate-limit registration and login, expire abandoned demo accounts, and implement backups. For larger datasets, move from H2 schema auto-update to migrations, indexed queries and pagination.
