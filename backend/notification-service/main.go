package main

import (
	"encoding/json"
	"log"
	"os"

	"time"

	"github.com/benzshaddow/parking-portal/shared/models"
	"github.com/benzshaddow/parking-portal/shared/rabbitmq"
	"github.com/joho/godotenv"
)

func main() {
	time.Local = time.FixedZone("Asia/Jakarta", 7*3600)
	_ = godotenv.Load("../.env")

	rabbitmq.Connect(os.Getenv("RABBITMQ_URL"))

	// Listen for new violations to send notifications
	rabbitmq.Consume("notification_queue", "violation.created", handleViolationCreated)

	log.Println("Notification service started. Waiting for messages...")

	// Keep service running
	select {}
}

func handleViolationCreated(body []byte) {
	var event models.ViolationCreatedEvent
	if err := json.Unmarshal(body, &event); err != nil {
		log.Printf("Error decoding event: %v", err)
		return
	}

	// Mocking email notification logic
	log.Println("-------------------------------------------")
	log.Println("[Notification]")
	log.Printf("Email sent to member for license plate: %s\n", event.LicensePlate)
	log.Printf("Violation ID: %d, Invoice ID: %s\n", event.ViolationID, event.InvoiceID)
	log.Printf("Fine Amount: Rp%.0f\n", event.FineAmount)
	log.Println("-------------------------------------------")
}
