
# EventHive – Event Management & Ticket Reservation System

EventHive is a RESTful backend application built to manage community events and ticket reservations efficiently. It provides a structured platform where users can register, authenticate, explore upcoming events, reserve tickets, and manage their bookings.

The platform supports two types of users: Attendees and Organizers. Attendees can discover events and book tickets, while organizers can publish events and manage their own event information.

The application emphasizes secure authentication, role-based authorization, relational database management, data validation, and transaction-safe booking operations.

---

## Project Information

- **Project Name:** EventHive
- **Project Type:** RESTful Backend API
- **Live Backend:** https://event-hive-six-swart.vercel.app/
- **GitHub Repository:** https://github.com/eyasinarafat3485-gif/EventHive-Event-ticket-booking-platform-backend
- **API Version:** v1
- **Database:** PostgreSQL (NeonDB)

---

## Key Features

### 1. User Authentication
- User registration with name, email, password, and role.
- Secure password hashing using bcrypt.
- Login authentication with JWT.
- Token-based protection for private endpoints.
- Support for attendee and organizer roles.
- Authentication and authorization middleware.

### 2. Event Management
- Organizers can publish new events.
- Public access to the complete event listing.
- Search events using title and description.
- Retrieve detailed information about an individual event.
- Update event information with ownership verification.
- Delete events with booking-related restrictions.
- Automatic management of event capacity and available seats.

### 3. Ticket Reservation
- Authenticated users can reserve multiple tickets.
- Automatic calculation of total booking prices.
- Validation of requested ticket quantities.
- Availability checks before confirming reservations.
- Prevention of booking an organizer's own event.
- Automatic reduction of available seats after booking.
- Transaction-based booking operations to maintain data consistency.

### 4. Booking Management
- View personal booking history.
- Retrieve associated event information with each booking.
- Cancel an existing reservation.
- Automatically restore reserved seats after cancellation.
- Prevent duplicate cancellation requests.
- Verify booking ownership before allowing cancellation.

### 5. Data Integrity & Security
- Parameterized SQL queries to prevent SQL injection.
- PostgreSQL transactions for critical operations.
- Row-level locking for booking and seat management operations.
- Input validation and resource existence checks.
- Centralized error handling.
- Consistent JSON response structure.

---

## Technology Stack

| Technology | Usage |
|---|---|
| Node.js | Server-side JavaScript runtime |
| TypeScript | Static typing and safer development |
| Express.js 5 | REST API development |
| PostgreSQL | Relational database management |
| NeonDB | Serverless PostgreSQL hosting |
| node-postgres (pg) | PostgreSQL connection and queries |
| JSON Web Token | User authentication |
| bcrypt | Password hashing |

### Development Approach

The backend follows a modular structure to separate API routing, request handling, and business logic.

- **Routes:** Define API endpoints and middleware.
- **Controllers:** Handle HTTP requests and responses.
- **Services:** Contain application logic and database operations.
- **Middleware:** Handle authentication, authorization, and errors.
- **Database:** PostgreSQL with parameterized SQL queries.

The project uses the native PostgreSQL driver (`pg`) for database operations.

---

## Installation & Local Setup

Follow the instructions below to run the application on your local machine.

### Step 1: Clone the Repository

```bash
git clone https://github.com/eyasinarafat3485-gif/EventHive-Event-ticket-booking-platform-backend.git
```

### Step 2: Navigate to the Project Folder

```bash
cd EventHive-Event-ticket-booking-platform-backend
```

### Step 3: Install Dependencies

```bash
npm install
```

### Step 4: Configure Environment Variables

Create a `.env` file in the root directory.

Add the following configuration:

```env
PORT=5000
DATABASE_URL=your_postgresql_connection_string
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=7d
```

Replace the placeholder values with your actual PostgreSQL connection string and JWT secret.

**Important:** Never commit your `.env` file or expose database credentials and JWT secrets in a public repository.

### Step 5: Start the Development Server

```bash
npm run dev
```

The API will start on the configured port.

### Local API Address

```text
http://localhost:5000/api/v1
```

---

# API Documentation

All API endpoints are grouped under the following base path:

```text
/api/v1
```

## 1. Authentication Module

Authentication endpoints allow users to create accounts and access the platform securely.

### Available Endpoints

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/auth/signup` | Public | Register a new account |
| POST | `/auth/login` | Public | Authenticate an existing user |

### A. User Registration

**Endpoint:**

```http
POST /api/v1/auth/signup
```

**Request Body:**

```json
{
  "name": "Sarah Connor",
  "email": "sarah@example.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

**Field Description:**

| Field | Type | Required | Description |
|---|---|---|---|
| name | String | Yes | User's full name |
| email | String | Yes | Unique email address |
| password | String | Yes | Account password |
| role | String | No | attendee or organizer |

**Role Configuration:**

- `attendee` – Default account role.
- `organizer` – Allows the user to create and manage their own events.

### B. User Login

**Endpoint:**

```http
POST /api/v1/auth/login
```

**Request Body:**

```json
{
  "email": "sarah@example.com",
  "password": "securePassword123"
}
```

After successful authentication, the API returns a JWT token that can be used to access protected endpoints.

---

## 2. Event Management Module

The event module provides functionality for publishing, discovering, updating, and removing events.

### Available Endpoints

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/events` | Organizer | Create an event |
| GET | `/events` | Public | Retrieve all events |
| GET | `/events/:id` | Public | Retrieve a specific event |
| PATCH | `/events/:id` | Event Owner | Update event information |
| DELETE | `/events/:id` | Event Owner | Delete an event |

### A. Create Event

**Endpoint:**

```http
POST /api/v1/events
```

**Access:** Organizer only.

**Request Body:**

```json
{
  "title": "TypeScript Workshop",
  "description": "Learn advanced TypeScript concepts and practical development techniques.",
  "category": "tech",
  "date": "2027-01-20T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500
}
```

**Event Fields:**

| Field | Type | Description |
|---|---|---|
| title | String | Event title |
| description | String | Event details |
| category | String | Event category |
| date | Date | Scheduled event date |
| location | String | Event location |
| total_seats | Number | Maximum ticket capacity |
| price | Number | Price per ticket |

The available seat count is initialized from the total seat capacity.

### B. Retrieve All Events

**Endpoint:**

```http
GET /api/v1/events
```

This endpoint is publicly accessible and returns the available event listing.

### C. Search Events

**Endpoint:**

```http
GET /api/v1/events?search=TypeScript
```

The search functionality matches event titles and descriptions using case-insensitive partial matching.

### D. Retrieve a Single Event

**Endpoint:**

```http
GET /api/v1/events/:id
```

Returns the requested event with relevant organizer information.

### E. Update an Event

**Endpoint:**

```http
PATCH /api/v1/events/:id
```

**Access:** Only the organizer who owns the event.

**Request Body Example:**

```json
{
  "title": "Advanced TypeScript Workshop",
  "total_seats": 60
}
```

The update operation supports partial updates.

When changing the total seat capacity, the system checks the number of confirmed tickets already sold. The new capacity cannot be lower than the confirmed tickets.

Updating an event price does not modify the total price of existing bookings.

### F. Delete an Event

**Endpoint:**

```http
DELETE /api/v1/events/:id
```

**Access:** Event owner only.

An event cannot be deleted while it has confirmed bookings.

Events without confirmed bookings can be deleted, and related cancelled bookings are handled according to the database's foreign-key cascade configuration.

---

## 3. Ticket Booking Module

The booking module allows authenticated users to reserve event tickets and manage their reservations.

### Available Endpoints

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/bookings` | Authenticated | Reserve tickets |
| GET | `/bookings` | Authenticated | View personal bookings |
| PATCH | `/bookings/:id/cancel` | Booking Owner | Cancel a reservation |

### A. Create a Booking

**Endpoint:**

```http
POST /api/v1/bookings
```

**Access:** Authenticated users.

**Request Body:**

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

The application validates the event, ticket quantity, event date, ownership restrictions, and available seat count before creating a reservation.

**Automatic Price Calculation:**

```text
Total Price = Event Price × Tickets Booked
```

For example:

```text
Event Price: 500
Tickets Booked: 2
Total Price: 1000
```

A successful booking is stored with the `confirmed` status.

The available seat count is reduced automatically after a successful booking.

### B. Retrieve Personal Bookings

**Endpoint:**

```http
GET /api/v1/bookings
```

Returns the authenticated user's booking history.

Each booking includes:
- Booking ID
- Event ID
- Attendee ID
- Number of tickets
- Total price
- Booking status
- Creation and update timestamps
- Related event information

The nested event information contains:

```json
{
  "id": 1,
  "title": "TypeScript Workshop",
  "date": "2027-01-20T10:00:00.000Z",
  "location": "Dhaka Tech Hub"
}
```

Only the current authenticated user's bookings are returned, ordered by newest first.

### C. Cancel a Booking

**Endpoint:**

```http
PATCH /api/v1/bookings/:id/cancel
```

**Access:** Booking owner only.

This endpoint allows users to cancel their own reservations before the event starts.

After a successful cancellation:

- The booking status changes to `cancelled`.
- The reserved ticket quantity is added back to the event's available seats.
- The booking's update timestamp is refreshed.
- The cancellation is committed as a database transaction.

A booking that has already been cancelled cannot be cancelled again.

---

# Authentication & Authorization

Protected endpoints require a valid JWT token in the request headers.

### Authorization Header

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

The authentication middleware also accepts a raw JWT token without the `Bearer` prefix.

### User Roles & Permissions

| Operation | Attendee | Organizer |
|---|---|---|
| Register / Login | Yes | Yes |
| Browse Events | Yes | Yes |
| View Event Details | Yes | Yes |
| Create Events | No | Yes |
| Update Own Events | No | Yes |
| Delete Own Events | No | Yes |
| Book Tickets | Yes | Yes |
| View Own Bookings | Yes | Yes |
| Cancel Own Bookings | Yes | Yes |

**Additional Authorization Rules:**

- Organizers cannot book tickets for their own events.
- Organizers can book tickets for events created by other organizers.
- Users cannot update or delete events owned by another organizer.
- Users cannot cancel bookings belonging to another user.

---

# Business Logic & Validation

EventHive implements application-level rules to maintain consistent event and booking data.

### Event Rules

1. Only authenticated organizers can create events.
2. Event updates require ownership verification.
3. Event deletion requires ownership verification.
4. Event dates must be valid.
5. Total seats must be a positive integer.
6. Event prices cannot be negative.
7. Event capacity cannot be reduced below confirmed tickets sold.
8. Events with confirmed bookings cannot be deleted.

### Booking Rules

1. Only authenticated users can create bookings.
2. The requested event must exist.
3. Users cannot book tickets for events that have already started.
4. Organizers cannot book their own events.
5. Ticket quantities must be positive integers.
6. Requested tickets cannot exceed available seats.
7. Booking totals are calculated automatically.
8. Successful bookings reduce the available seat count.
9. Existing booking prices remain unchanged after event price updates.

### Cancellation Rules

1. The booking must exist.
2. Only the booking owner can cancel it.
3. Already cancelled bookings cannot be cancelled again.
4. Bookings cannot be cancelled after the event has started.
5. Successful cancellation changes the booking status to `cancelled`.
6. Cancelled tickets are returned to the event's available seat count.

---

# Database & Transaction Management

The application uses PostgreSQL as its relational database, hosted through NeonDB.

The database manages three primary entities:

| Table | Responsibility |
|---|---|
| users | Stores account and authentication information |
| events | Stores event details, capacity, pricing, and organizer references |
| bookings | Stores ticket reservations and booking status |

### Relational Structure

- Each organizer can create multiple events.
- Each event belongs to an organizer.
- Each user can have multiple bookings.
- Each booking belongs to one event.
- Each booking references the user who made the reservation.

### Data Consistency

The booking operations use PostgreSQL transactions to ensure related changes remain consistent.

For example, creating a booking involves:

1. Starting a transaction.
2. Locking the relevant event row.
3. Checking event availability.
4. Reducing available seats.
5. Inserting the booking record.
6. Committing the transaction.

Cancellation follows a similar transactional approach to update the booking status and restore available seats together.

If an operation fails, the transaction is rolled back to prevent partial database updates.

The application uses parameterized queries through `pg` to safely communicate with PostgreSQL.

---

# Standard API Response Structure

The API follows a consistent JSON response convention.

### Successful Response

```json
{
  "success": true,
  "message": "Request completed successfully",
  "data": {}
}
```

### Error Response

```json
{
  "success": false,
  "message": "An error occurred"
}
```

### HTTP Status Codes

| Status Code | Meaning |
|---|---|
| 200 | Request completed successfully |
| 201 | Resource created successfully |
| 400 | Invalid input or business rule violation |
| 401 | Authentication required or invalid token |
| 403 | Insufficient permissions |
| 404 | Requested resource not found |
| 409 | Resource state conflict |
| 500 | Internal server error |

---

# Testing

API endpoints can be tested using Postman.

Recommended testing scenarios include:

- User registration and login.
- JWT authentication and protected routes.
- Attendee and organizer authorization.
- Event creation, retrieval, search, and updates.
- Event ownership verification.
- Event deletion restrictions.
- Successful and unsuccessful ticket reservations.
- Booking price calculation.
- Available seat management.
- Personal booking history.
- Booking cancellation and seat restoration.
- Invalid inputs and error responses.
- Concurrent booking requests and seat availability.

---

# Technical Interview Discussion

**Interview Video:**  
https://drive.google.com/file/d/1r0jXcoFLC-3J5v1eicGpVpxbjf1ZeGkv/view

The recorded technical discussion covers two important backend concepts related to the assignment:

1. JWT Authentication Flow
2. Role-Based Authorization

These topics demonstrate the authentication and access-control approach used in the project.

---

# Developer

**Md. Eyasin Arafat**

- **GitHub:** https://github.com/eyasinarafat3485-gif
- **LinkedIn:** https://www.linkedin.com/in/md-eyasin-arafat-webdev
- **Portfolio:** https://eyasinarafat.bengalit.com.bd/

---

## Project Overview

EventHive demonstrates practical backend development concepts, including REST API architecture, TypeScript, relational database design, authentication, authorization, SQL transactions, data validation, and event-driven booking workflows.

The goal is to build a reliable and maintainable backend system that handles event management and ticket reservations while keeping application data consistent and secure.
