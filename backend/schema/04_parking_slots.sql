-- ParkingSlotMaster table

CREATE TABLE IF NOT EXISTS ParkingSlotMaster (
    Id SERIAL PRIMARY KEY,
    LocationId INTEGER NOT NULL,
    SlotNumber VARCHAR(50) NOT NULL,
    FloorNo INTEGER NOT NULL DEFAULT 0,
    Status VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE'
        CHECK (Status IN ('AVAILABLE', 'OCCUPIED', 'MAINTENANCE')),
    SortOrder INTEGER DEFAULT 0,
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_slot_location
        FOREIGN KEY (LocationId) REFERENCES ParkingLocationMaster(Id),
    UNIQUE (LocationId, SlotNumber)
);

CREATE INDEX IF NOT EXISTS idx_slot_location ON ParkingSlotMaster(LocationId);

