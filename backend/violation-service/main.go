package main

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"os"
	"time"

	"github.com/benzshaddow/parking-portal/shared/database"
	"github.com/benzshaddow/parking-portal/shared/models"
	"github.com/benzshaddow/parking-portal/shared/rabbitmq"
	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/logger"
	"github.com/joho/godotenv"
	"github.com/minio/minio-go/v7"
	"github.com/minio/minio-go/v7/pkg/credentials"
)

var minioClient *minio.Client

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
	database.DB.AutoMigrate(&models.Violation{}, &models.Invoice{})

	rabbitmq.Connect(os.Getenv("RABBITMQ_URL"))

	var err error
	minioClient, err = minio.New(os.Getenv("MINIO_ENDPOINT"), &minio.Options{
		Creds:  credentials.NewStaticV4(os.Getenv("MINIO_ACCESS_KEY"), os.Getenv("MINIO_SECRET_KEY"), ""),
		Secure: false,
	})
	if err != nil {
		log.Fatalln("Failed to init minio", err)
	}

	rabbitmq.Consume("violation_payment_queue", "payment.completed", handlePaymentCompleted)

	app := fiber.New()
	app.Use(logger.New())

	app.Post("/api/violations", submitViolation)
	app.Get("/api/violations", getViolations)

	log.Fatal(app.Listen(":3001"))
}

type CalculateRequest struct {
	LicensePlate  string    `json:"licensePlate"`
	ViolationType string    `json:"violationType"`
	Timestamp     time.Time `json:"timestamp"`
}

type CalculateResponse struct {
	RuleVersion      int     `json:"ruleVersion"`
	BaseAmount       float64 `json:"baseAmount"`
	TimeMultiplier   float64 `json:"timeMultiplier"`
	RepeatMultiplier float64 `json:"repeatMultiplier"`
	FineAmount       float64 `json:"fineAmount"`
}

func submitViolation(c *fiber.Ctx) error {
	plate := c.FormValue("licensePlate")
	vType := c.FormValue("violationType")
	loc := c.FormValue("location")
	timestampStr := c.FormValue("timestamp")
	
	timestamp, err := time.Parse(time.RFC3339, timestampStr)
	if err != nil {
		timestamp = time.Now()
	}

	photo, err := c.FormFile("photo")
	var photoURL string
	if err == nil {
		file, _ := photo.Open()
		defer file.Close()

		objectName := time.Now().Format("20060102150405") + "-" + photo.Filename
		_, err = minioClient.PutObject(context.Background(), "violations", objectName, file, photo.Size, minio.PutObjectOptions{
			ContentType: photo.Header.Get("Content-Type"),
		})
		if err == nil {
			photoURL = "http://" + os.Getenv("MINIO_ENDPOINT") + "/violations/" + objectName
		}
	}

	// Synchronous HTTP Call to Rules Service
	rulesURL := os.Getenv("RULES_SERVICE_URL")
	if rulesURL == "" {
		rulesURL = "http://localhost:3002"
	}

	calcReq := CalculateRequest{
		LicensePlate:  plate,
		ViolationType: vType,
		Timestamp:     timestamp,
	}
	reqBody, _ := json.Marshal(calcReq)

	resp, err := http.Post(rulesURL+"/api/rules/calculate", "application/json", bytes.NewBuffer(reqBody))
	if err != nil || resp.StatusCode != 200 {
		return c.Status(500).JSON(fiber.Map{"error": "failed to calculate fine"})
	}

	var calcRes CalculateResponse
	json.NewDecoder(resp.Body).Decode(&calcRes)
	resp.Body.Close()

	// Save Violation
	violation := models.Violation{
		LicensePlate:     plate,
		ViolationType:    vType,
		Location:         loc,
		Timestamp:        timestamp,
		PhotoURL:         photoURL,
		RuleVersion:      calcRes.RuleVersion,
		BaseAmount:       calcRes.BaseAmount,
		TimeMultiplier:   calcRes.TimeMultiplier,
		RepeatMultiplier: calcRes.RepeatMultiplier,
		FineAmount:       calcRes.FineAmount,
	}

	tx := database.DB.Begin()
	if err := tx.Create(&violation).Error; err != nil {
		tx.Rollback()
		return c.Status(500).JSON(fiber.Map{"error": "could not save violation"})
	}

	// Create Invoice
	invoiceID := fmt.Sprintf("INV-%d-%d", time.Now().Unix(), violation.ID)
	invoice := models.Invoice{
		ID:          invoiceID,
		ViolationID: violation.ID,
		Amount:      violation.FineAmount,
		Status:      "UNPAID",
	}

	if err := tx.Create(&invoice).Error; err != nil {
		tx.Rollback()
		return c.Status(500).JSON(fiber.Map{"error": "could not create invoice"})
	}
	tx.Commit()

	// Publish Async Event
	event := models.ViolationCreatedEvent{
		ViolationID:  violation.ID,
		InvoiceID:    invoice.ID,
		LicensePlate: violation.LicensePlate,
		FineAmount:   violation.FineAmount,
	}
	rabbitmq.Publish("violation.created", event)

	return c.JSON(fiber.Map{
		"violation": violation,
		"invoice":   invoice,
	})
}

// Return violations with their invoices for the frontend
type MemberViolationResponse struct {
	ID               uint      `json:"id"`
	LicensePlate     string    `json:"licensePlate"`
	ViolationType    string    `json:"violationType"`
	Location         string    `json:"location"`
	Timestamp        time.Time `json:"timestamp"`
	PhotoURL         string    `json:"photoUrl"`
	RuleVersion      int       `json:"ruleVersion"`
	BaseAmount       float64   `json:"baseAmount"`
	TimeMultiplier   float64   `json:"timeMultiplier"`
	RepeatMultiplier float64   `json:"repeatMultiplier"`
	FineAmount       float64   `json:"fineAmount"`
	InvoiceID        string    `json:"invoiceId"`
	Status           string    `json:"status"`
}

func getViolations(c *fiber.Ctx) error {
	plate := c.Query("licensePlate")
	
	var results []MemberViolationResponse
	query := database.DB.Table("violations").
		Select("violations.id, violations.license_plate, violations.violation_type, violations.location, violations.timestamp, violations.photo_url, violations.rule_version, violations.base_amount, violations.time_multiplier, violations.repeat_multiplier, violations.fine_amount, invoices.id as invoice_id, invoices.status").
		Joins("JOIN invoices ON invoices.violation_id = violations.id").
		Order("violations.timestamp desc")
		
	if plate != "" {
		query = query.Where("violations.license_plate = ?", plate)
	}
	
	if err := query.Find(&results).Error; err != nil {
		return c.Status(500).JSON(fiber.Map{"error": "could not fetch violations"})
	}
	
	return c.JSON(results)
}

func handlePaymentCompleted(body []byte) {
	var event models.PaymentCompletedEvent
	if err := json.Unmarshal(body, &event); err != nil {
		log.Printf("Error decoding event: %v", err)
		return
	}

	database.DB.Model(&models.Invoice{}).Where("id = ?", event.InvoiceID).Update("status", "PAID")
	log.Printf("Updated invoice %s to PAID", event.InvoiceID)
}
