FROM node:22-alpine AS ui
WORKDIR /ui
COPY web/package*.json ./
RUN npm ci
COPY web/ .
RUN npm run build

FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /build
COPY pom.xml .
COPY src src
COPY --from=ui /ui/dist src/main/resources/static
RUN mvn -B clean verify

FROM eclipse-temurin:21-jre
WORKDIR /app
RUN mkdir data && chown 10001:10001 data
COPY --from=build /build/target/*.jar app.jar
USER 10001:10001
EXPOSE 8080
ENTRYPOINT ["java","-jar","app.jar"]
