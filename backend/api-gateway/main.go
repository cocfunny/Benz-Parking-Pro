package main

import (
	"log"
	"os"
	"time"

	"github.com/benzshaddow/parking-portal/shared/database"
	"github.com/benzshaddow/parking-portal/shared/models"
	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"
	"github.com/gofiber/fiber/v2/middleware/logger"
	"github.com/gofiber/fiber/v2/middleware/proxy"
	"github.com/golang-jwt/jwt/v5"
	"github.com/joho/godotenv"
)

type LoginRequest struct {
	Username string `json:"username"`
	Password string `json:"password"`
}

type LoginResponse struct {
	Token        string `json:"token"`
	Role         string `json:"role"`
	LicensePlate string `json:"licensePlate,omitempty"`
}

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

	app := fiber.New()
	app.Use(logger.New())
	app.Use(cors.New())

	app.Post("/api/login", login)
	app.Get("/api/members", authMiddleware, getMembers)

	// Proxy to other services
	app.All("/api/violations/*", authMiddleware, func(c *fiber.Ctx) error {
		url := os.Getenv("VIOLATION_SERVICE_URL")
		if url == "" { url = "http://localhost:3001" }
		err := proxy.Do(c, url+c.OriginalURL())
		c.Response().Header.Set("Access-Control-Allow-Origin", "*")
		return err
	})

	app.All("/api/rules/*", authMiddleware, func(c *fiber.Ctx) error {
		url := os.Getenv("RULES_SERVICE_URL")
		if url == "" { url = "http://localhost:3002" }
		err := proxy.Do(c, url+c.OriginalURL())
		c.Response().Header.Set("Access-Control-Allow-Origin", "*")
		return err
	})

	app.All("/api/payments/*", authMiddleware, func(c *fiber.Ctx) error {
		url := os.Getenv("PAYMENT_SERVICE_URL")
		if url == "" { url = "http://localhost:3003" }
		err := proxy.Do(c, url+c.OriginalURL())
		c.Response().Header.Set("Access-Control-Allow-Origin", "*")
		return err
	})

	log.Fatal(app.Listen(":3000"))
}

func login(c *fiber.Ctx) error {
	var req LoginRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(400).JSON(fiber.Map{"error": "invalid request"})
	}

	var user models.User
	if err := database.DB.Where("username = ? AND password = ?", req.Username, req.Password).First(&user).Error; err != nil {
		return c.Status(401).JSON(fiber.Map{"error": "unauthorized"})
	}

	// Create JWT token
	claims := jwt.MapClaims{
		"id":           user.ID,
		"username":     user.Username,
		"role":         user.Role,
		"licensePlate": user.LicensePlate,
		"exp":          time.Now().Add(time.Hour * 72).Unix(),
	}
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	t, err := token.SignedString([]byte(os.Getenv("JWT_SECRET")))
	if err != nil {
		return c.Status(500).SendString("Could not login")
	}

	return c.JSON(LoginResponse{
		Token:        t,
		Role:         user.Role,
		LicensePlate: user.LicensePlate,
	})
}

func authMiddleware(c *fiber.Ctx) error {
	if c.Method() == "OPTIONS" {
		return c.SendStatus(204)
	}

	tokenString := c.Get("Authorization")
	if len(tokenString) > 7 && tokenString[:7] == "Bearer " {
		tokenString = tokenString[7:]
	} else {
		return c.Status(401).JSON(fiber.Map{"error": "missing token"})
	}

	token, err := jwt.Parse(tokenString, func(token *jwt.Token) (interface{}, error) {
		return []byte(os.Getenv("JWT_SECRET")), nil
	})

	if err != nil || !token.Valid {
		return c.Status(401).JSON(fiber.Map{"error": "invalid token"})
	}

	claims := token.Claims.(jwt.MapClaims)
	c.Locals("user_role", claims["role"])
	c.Locals("license_plate", claims["licensePlate"])

	return c.Next()
}

func getMembers(c *fiber.Ctx) error {
	var users []models.User
	if err := database.DB.Where("role = ?", "member").Find(&users).Error; err != nil {
		return c.Status(500).JSON(fiber.Map{"error": "could not fetch members"})
	}
	return c.JSON(users)
}
