package models

import (
	"time"
)

type User struct {
	ID           uint   `json:"id" gorm:"primaryKey"`
	Username     string `json:"username" gorm:"unique"`
	Password     string `json:"-"`
	Role         string `json:"role"`
	LicensePlate string `json:"licensePlate"`
}

type Rule struct {
	ID                     uint      `json:"id" gorm:"primaryKey"`
	Version                int       `json:"version" gorm:"unique"`
	CreatedAt              time.Time `json:"createdAt"`
	BaseExpiredMeter       float64   `json:"baseExpiredMeter"`
	BaseNoParking          float64   `json:"baseNoParking"`
	BaseBlockingHydrant    float64   `json:"baseBlockingHydrant"`
	BaseDisabledSpot       float64   `json:"baseDisabledSpot"`
	TimeMultiplierDay      float64   `json:"timeMultiplierDay"`
	TimeMultiplierNight    float64   `json:"timeMultiplierNight"`
	RepeatMultiplier0      float64   `json:"repeatMultiplier0" gorm:"column:repeat_multiplier_0"`
	RepeatMultiplier1      float64   `json:"repeatMultiplier1" gorm:"column:repeat_multiplier_1"`
	RepeatMultiplier2Plus  float64   `json:"repeatMultiplier2Plus" gorm:"column:repeat_multiplier_2_plus"`
}

type Violation struct {
	ID               uint      `json:"id" gorm:"primaryKey"`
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
}

type Invoice struct {
	ID          string    `json:"id" gorm:"primaryKey"` // e.g. INV-1234
	ViolationID uint      `json:"violationId"`
	Amount      float64   `json:"amount"`
	Status      string    `json:"status"` // UNPAID, PAID
	CreatedAt   time.Time `json:"createdAt"`
}

type Transaction struct {
	ID            uint      `json:"id" gorm:"primaryKey"`
	InvoiceID     string    `json:"invoiceId"`
	Amount        float64   `json:"amount"`
	Status        string    `json:"status"` // SUCCESS, FAILED
	TransactionID string    `json:"transactionId"`
	CreatedAt     time.Time `json:"createdAt"`
}

// Events
type ViolationCreatedEvent struct {
	ViolationID   uint      `json:"violationId"`
	InvoiceID     string    `json:"invoiceId"`
	LicensePlate  string    `json:"licensePlate"`
	FineAmount    float64   `json:"fineAmount"`
}

type PaymentCompletedEvent struct {
	InvoiceID string `json:"invoiceId"`
}
