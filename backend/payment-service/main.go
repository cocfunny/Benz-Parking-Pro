package main

import (
	"log"
	"os"
	"time"

	"github.com/benzshaddow/parking-portal/shared/database"
	"github.com/benzshaddow/parking-portal/shared/models"
	"github.com/benzshaddow/parking-portal/shared/rabbitmq"
	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/logger"
	"github.com/google/uuid"
	"github.com/joho/godotenv"
)

func main() {
	time.Local = time.FixedZone("Asia/Jakarta", 7*3600)
	_ = godotenv.Load("../.env")

	database.Connect(
		os.Getenv("DB_HOST"),
		os.Getenv("DB_USER"),
		os.Getenv("DB_PASSWORD"),
		os.Getenv("DB_NAME"),
		os.Getenv("DB_PORT"),
	)
	database.DB.AutoMigrate(&models.Transaction{})

	rabbitmq.Connect(os.Getenv("RABBITMQ_URL"))

	app := fiber.New()
	app.Use(logger.New())

	app.Post("/api/payments/charge", chargePayment)

	log.Fatal(app.Listen(":3003"))
}

type ChargeRequest struct {
	InvoiceID string  `json:"invoice_id"`
	Amount    float64 `json:"amount"`
	Scenario  string  `json:"scenario"` // "success" or "failed"
}

func chargePayment(c *fiber.Ctx) error {
	var req ChargeRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(400).JSON(fiber.Map{"error": "invalid request"})
	}

	transactionID := uuid.New().String()
	status := "failed"
	if req.Scenario == "success" {
		status = "success"
	}

	transaction := models.Transaction{
		InvoiceID:     req.InvoiceID,
		Amount:        req.Amount,
		Status:        status,
		TransactionID: transactionID,
	}

	if err := database.DB.Create(&transaction).Error; err != nil {
		return c.Status(500).JSON(fiber.Map{"error": "could not record transaction"})
	}

	if status == "success" {
		event := models.PaymentCompletedEvent{
			InvoiceID: req.InvoiceID,
		}
		rabbitmq.Publish("payment.completed", event)
	}

	return c.JSON(fiber.Map{
		"status":         status,
		"transaction_id": transactionID,
	})
}
