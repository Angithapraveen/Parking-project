-- WhatsAppActivityLog table

CREATE TABLE IF NOT EXISTS WhatsAppActivityLog (
    LogId SERIAL PRIMARY KEY,
    PhoneNumber VARCHAR(20) NOT NULL,
    MessageType VARCHAR(20) NOT NULL
        CHECK (MessageType IN ('INCOMING', 'OUTGOING')),
    MessageText TEXT NOT NULL,
    ParkingRecordId INTEGER,
    Status VARCHAR(20) NOT NULL
        CHECK (Status IN ('SENT', 'DELIVERED', 'FAILED')),
    CreatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_whatsapp_transaction
        FOREIGN KEY (ParkingRecordId) REFERENCES ParkingTransaction(Id)
);

CREATE INDEX IF NOT EXISTS idx_whatsapp_phone ON WhatsAppActivityLog(PhoneNumber);
CREATE INDEX IF NOT EXISTS idx_whatsapp_record ON WhatsAppActivityLog(ParkingRecordId);

