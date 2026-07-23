package main

import (
	"log"
	"os"
	"time"

	"github.com/benzshaddow/parking-portal/shared/database"
	"github.com/benzshaddow/parking-portal/shared/models"
	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/logger"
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
	database.DB.AutoMigrate(&models.Rule{})

	app := fiber.New()
	app.Use(logger.New())

	app.Get("/api/rules/current", getCurrentRules)
	app.Post("/api/rules", updateRules)
	app.Post("/api/rules/calculate", calculateFine)

	log.Fatal(app.Listen(":3002"))
}

func getCurrentRules(c *fiber.Ctx) error {
	var rule models.Rule
	if err := database.DB.Order("version desc").First(&rule).Error; err != nil {
		return c.Status(500).JSON(fiber.Map{"error": "could not fetch rules"})
	}
	return c.JSON(rule)
}

func updateRules(c *fiber.Ctx) error {
	var newRule models.Rule
	if err := c.BodyParser(&newRule); err != nil {
		return c.Status(400).JSON(fiber.Map{"error": "invalid request"})
	}

	var latestRule models.Rule
	database.DB.Order("version desc").First(&latestRule)

	newRule.ID = 0
	newRule.Version = latestRule.Version + 1
	newRule.CreatedAt = time.Now()

	if err := database.DB.Create(&newRule).Error; err != nil {
		log.Println("DB Create Error:", err)
		return c.Status(500).JSON(fiber.Map{"error": "could not update rules"})
	}

	return c.JSON(newRule)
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

func calculateFine(c *fiber.Ctx) error {
	var req CalculateRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(400).JSON(fiber.Map{"error": "invalid request"})
	}

	var rule models.Rule
	if err := database.DB.Order("version desc").First(&rule).Error; err != nil {
		return c.Status(500).JSON(fiber.Map{"error": "could not fetch rule"})
	}

	var baseAmount float64
	switch req.ViolationType {
	case "expired_meter":
		baseAmount = rule.BaseExpiredMeter
	case "no_parking_zone":
		baseAmount = rule.BaseNoParking
	case "blocking_hydrant":
		baseAmount = rule.BaseBlockingHydrant
	case "disabled_spot":
		baseAmount = rule.BaseDisabledSpot
	default:
		baseAmount = 0
	}

	loc := time.FixedZone("Asia/Jakarta", 7*3600)
	jakartaTime := req.Timestamp.In(loc)
	hour := jakartaTime.Hour()

	timeMultiplier := rule.TimeMultiplierDay
	if hour >= 22 || hour < 6 {
		timeMultiplier = rule.TimeMultiplierNight
	}

	var priorUnpaid int64
	ninetyDaysAgo := time.Now().In(loc).AddDate(0, 0, -90)
	
	// Need to check invoices, not violations, for UNPAID status.
	database.DB.Table("invoices").
		Joins("JOIN violations ON invoices.violation_id = violations.id").
		Where("violations.license_plate = ? AND invoices.status = ? AND violations.timestamp >= ?", req.LicensePlate, "UNPAID", ninetyDaysAgo).
		Count(&priorUnpaid)

	repeatMultiplier := rule.RepeatMultiplier0
	if priorUnpaid == 1 {
		repeatMultiplier = rule.RepeatMultiplier1
	} else if priorUnpaid >= 2 {
		repeatMultiplier = rule.RepeatMultiplier2Plus
	}

	fineAmount := baseAmount * timeMultiplier * repeatMultiplier

	return c.JSON(CalculateResponse{
		RuleVersion:      rule.Version,
		BaseAmount:       baseAmount,
		TimeMultiplier:   timeMultiplier,
		RepeatMultiplier: repeatMultiplier,
		FineAmount:       fineAmount,
	})
}
