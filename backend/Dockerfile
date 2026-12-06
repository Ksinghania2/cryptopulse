FROM eclipse-temurin:25-jdk-jammy AS builder
WORKDIR /workspace
COPY .mvn .mvn
COPY mvnw mvnw.cmd pom.xml ./
RUN ./mvnw dependency:go-offline -q
COPY src src
RUN ./mvnw package -DskipTests -q

FROM eclipse-temurin:25-jre-jammy
WORKDIR /app
COPY --from=builder /workspace/target/*.jar app.jar
EXPOSE 8080
ENV PORT=8080
ENV CORS_ALLOWED_ORIGINS="*"
ENTRYPOINT ["sh", "-c", "java -Dserver.port=${PORT} -jar app.jar"]
