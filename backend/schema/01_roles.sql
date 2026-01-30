-- RoleMaster table

CREATE TABLE IF NOT EXISTS RoleMaster (
    Id SERIAL PRIMARY KEY,
    Name VARCHAR(50) NOT NULL UNIQUE,
    Description TEXT,
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Default roles
INSERT INTO RoleMaster (Name, Description)
VALUES ('ADMIN', 'System Administrator')
ON CONFLICT (Name) DO NOTHING;

INSERT INTO RoleMaster (Name, Description)
VALUES ('DRIVER', 'Valet Driver')
ON CONFLICT (Name) DO NOTHING;

INSERT INTO RoleMaster (Name, Description)
VALUES ('OWNER', 'Location Owner')
ON CONFLICT (Name) DO NOTHING;