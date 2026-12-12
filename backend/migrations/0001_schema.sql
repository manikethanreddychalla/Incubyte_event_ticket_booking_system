CREATE TABLE users (
 id TEXT PRIMARY KEY NOT NULL,
 email TEXT UNIQUE NOT NULL,
 name TEXT NOT NULL,
 passwordHash TEXT NOT NULL,
 role TEXT NOT NULL DEFAULT 'USER' CHECK(role IN ('USER','ADMIN'))
);
-- statement
CREATE TABLE events (
 id TEXT PRIMARY KEY NOT NULL,
 code TEXT UNIQUE NOT NULL,
 name TEXT NOT NULL,
 venue TEXT NOT NULL,
 category TEXT NOT NULL,
 startsAt TEXT NOT NULL,
 priceCents INTEGER NOT NULL CHECK(priceCents >= 0),
 seatsAvailable INTEGER NOT NULL CHECK(seatsAvailable >= 0)
);
-- statement
CREATE INDEX upcoming ON events(startsAt);
-- statement
CREATE TABLE bookings (
 id TEXT PRIMARY KEY NOT NULL,
 userId TEXT NOT NULL REFERENCES users(id),
 eventId TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
 tickets INTEGER NOT NULL CHECK(tickets > 0),
 totalPriceCents INTEGER NOT NULL,
 status TEXT NOT NULL DEFAULT 'CONFIRMED' CHECK(status IN ('CONFIRMED','CANCELLED')),
 bookedAt TEXT NOT NULL,
 cancelledAt TEXT
);
-- statement
CREATE INDEX history ON bookings(userId, bookedAt);
-- statement
CREATE INDEX attendance ON bookings(eventId, status);
-- statement
-- Triggers participate in the same statement as the conditional insert/update.
CREATE TRIGGER reserve AFTER INSERT ON bookings WHEN NEW.status='CONFIRMED'
BEGIN
 UPDATE events SET seatsAvailable=seatsAvailable-NEW.tickets WHERE id=NEW.eventId;
END;
-- statement
CREATE TRIGGER restore AFTER UPDATE OF status ON bookings
WHEN OLD.status='CONFIRMED' AND NEW.status='CANCELLED'
BEGIN
 UPDATE events SET seatsAvailable=seatsAvailable+OLD.tickets WHERE id=OLD.eventId;
END;
