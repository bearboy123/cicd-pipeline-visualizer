CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE IF NOT EXISTS bookings (
  id serial PRIMARY KEY,
  resource text NOT NULL,
  during tstzrange NOT NULL,
  owner text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT bookings_no_resource_time_overlap
    EXCLUDE USING gist (resource WITH =, during WITH &&)
);
