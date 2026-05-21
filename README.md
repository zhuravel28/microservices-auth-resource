# Практична робота 5: Мікросервісна архітектура

## Тема

Проєктування та розгортання мікросервісної системи.

## Варіант

Варіант 5: Auth + Resource API.

## Сервіси

### 1. Auth Service

Порт: `3001`

Відповідає за:
- реєстрацію користувачів;
- авторизацію;
- створення JWT-токена;
- перевірку токена.

### 2. Resource Service

Порт: `3002`

Відповідає за:
- створення нотаток;
- перегляд нотаток;
- редагування нотаток;
- видалення нотаток.

Resource Service перевіряє JWT-токен через Auth Service.

### 3. API Gateway

Порт: `8080`

Використовується Nginx. Gateway маршрутизує запити до потрібного сервісу.

## Архітектурна схема

```mermaid
flowchart LR
    Client[Клієнт / Postman] --> Gateway[API Gateway Nginx :8080]

    Gateway --> Auth[Auth Service :3001]
    Gateway --> Resource[Resource Service :3002]

    Auth --> AuthDB[(Auth DB SQLite)]
    Resource --> ResourceDB[(Resource DB SQLite)]

    Resource -->|HTTP /auth/validate| Auth
```

## Комунікація між сервісами

У проєкті використовується синхронна HTTP-комунікація.

Resource Service при кожному запиті до захищених ресурсів звертається до Auth Service:

```text
Resource Service → Auth Service
POST /auth/validate
```

Якщо токен правильний, користувач отримує доступ до нотаток. Якщо токен неправильний або відсутній, повертається помилка `401 Unauthorized`.

## Запуск проєкту

У корені проєкту виконати команду:

```bash
docker-compose up --build
```

Після запуску сервіси будуть доступні:

```text
API Gateway: http://localhost:8080
Auth Service: http://localhost:3001
Resource Service: http://localhost:3002
```

## Перевірка health endpoints

Auth Service:

```bash
GET http://localhost:8080/health/auth
```

Resource Service:

```bash
GET http://localhost:8080/health/resource
```

## Приклади запитів

### 1. Реєстрація

```http
POST http://localhost:8080/api/auth/register
Content-Type: application/json

{
  "username": "user1",
  "password": "123456"
}
```

### 2. Логін

```http
POST http://localhost:8080/api/auth/login
Content-Type: application/json

{
  "username": "user1",
  "password": "123456"
}
```

У відповіді буде JWT-токен.

### 3. Створити нотатку

```http
POST http://localhost:8080/api/notes
Authorization: Bearer TOKEN
Content-Type: application/json

{
  "title": "Перша нотатка",
  "content": "Текст нотатки"
}
```

### 4. Отримати всі нотатки

```http
GET http://localhost:8080/api/notes
Authorization: Bearer TOKEN
```

### 5. Оновити нотатку

```http
PUT http://localhost:8080/api/notes/1
Authorization: Bearer TOKEN
Content-Type: application/json

{
  "title": "Оновлена нотатка",
  "content": "Новий текст"
}
```

### 6. Видалити нотатку

```http
DELETE http://localhost:8080/api/notes/1
Authorization: Bearer TOKEN
```

## OpenAPI

OpenAPI-документація знаходиться у файлах:

```text
services/auth-service/openapi.yaml
services/resource-service/openapi.yaml
```

## Висновок

У роботі реалізовано мікросервісну систему з двома незалежними сервісами та API Gateway. Кожен сервіс має власну базу даних SQLite, власний Dockerfile та окремий OpenAPI-файл. Міжсервісна комунікація реалізована через HTTP-запит від Resource Service до Auth Service для перевірки JWT-токена.