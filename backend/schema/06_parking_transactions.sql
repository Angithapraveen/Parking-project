-- ParkingTransaction table

CREATE TABLE IF NOT EXISTS ParkingTransaction (
    Id SERIAL PRIMARY KEY,
    VehicleId INTEGER NOT NULL,
    DriverId INTEGER NOT NULL,
    SlotId INTEGER NOT NULL,
    CheckInTime TIMESTAMP NOT NULL,
    CheckOutTime TIMESTAMP,
    Status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
        CHECK (Status IN ('ACTIVE', 'COMPLETED', 'CANCELLED')),
    ReturnRequested BOOLEAN DEFAULT FALSE,
    ReturnRequestedAt TIMESTAMP,
    Notes TEXT,
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_tx_vehicle FOREIGN KEY (VehicleId) REFERENCES VehicleMaster(Id),
    CONSTRAINT fk_tx_driver FOREIGN KEY (DriverId) REFERENCES UserMaster(Id),
    CONSTRAINT fk_tx_slot FOREIGN KEY (SlotId) REFERENCES ParkingSlotMaster(Id)
);

CREATE INDEX IF NOT EXISTS idx_transaction_vehicle ON ParkingTransaction(VehicleId);
CREATE INDEX IF NOT EXISTS idx_transaction_driver ON ParkingTransaction(DriverId);
CREATE INDEX IF NOT EXISTS idx_transaction_slot ON ParkingTransaction(SlotId);
CREATE INDEX IF NOT EXISTS idx_transaction_status ON ParkingTransaction(Status);
