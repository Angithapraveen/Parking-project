-- UserLocationMapping Table
-- Maps users to one or more parking locations

CREATE TABLE IF NOT EXISTS UserLocationMapping (
    Id SERIAL PRIMARY KEY,
    UserId INT NOT NULL,
    LocationId INT NOT NULL,
    AssignedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_ulm_user
        FOREIGN KEY (UserId)
        REFERENCES UserMaster(Id)
        ON DELETE CASCADE,

    CONSTRAINT fk_ulm_location
        FOREIGN KEY (LocationId)
        REFERENCES ParkingLocationMaster(Id)
        ON DELETE CASCADE,

    -- Prevent duplicate user-location mapping
    CONSTRAINT uq_user_location UNIQUE (UserId, LocationId)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_ulm_user ON UserLocationMapping(UserId);
CREATE INDEX IF NOT EXISTS idx_ulm_location ON UserLocationMapping(LocationId);
