-- VehicleMaster table

CREATE TABLE IF NOT EXISTS VehicleMaster (
    Id SERIAL PRIMARY KEY,
    VehicleNumber VARCHAR(50) NOT NULL UNIQUE,
    VehicleType VARCHAR(50),
    Color VARCHAR(50),
    Brand VARCHAR(100),
    Model VARCHAR(100),
    CustomerPhone VARCHAR(20) NOT NULL,
    CustomerName VARCHAR(255),
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

