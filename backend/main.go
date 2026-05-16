package main

import (
	"encoding/json"
	"fmt"
	"log"
	"math"
	"net/http"
	"os"
	"strings"
	"time"
)

type AuditRequest struct {
	ApplicationName    string  `json:"applicationName"`
	TargetURL          string  `json:"targetUrl"`
	BundleSizeKB       float64 `json:"bundleSizeKb"`
	JsRequests         int     `json:"jsRequests"`
	ImageCount         int     `json:"imageCount"`
	UnoptimizedImages  int     `json:"unoptimizedImages"`
	ThirdPartyScripts  int     `json:"thirdPartyScripts"`
	LighthouseScore    float64 `json:"lighthouseScore"`
	CarbonPerVisitGCO2 float64 `json:"carbonPerVisitGco2"`
	UsesLazyLoading    bool    `json:"usesLazyLoading"`
	UsesCodeSplitting  bool    `json:"usesCodeSplitting"`
	UsesGreenHosting   bool    `json:"usesGreenHosting"`
}

type Recommendation struct {
	Priority string `json:"priority"`
	Title    string `json:"title"`
	Details  string `json:"details"`
}

type AuditResponse struct {
	ApplicationName string           `json:"applicationName"`
	TargetURL       string           `json:"targetUrl"`
	EcoScore        int              `json:"ecoScore"`
	EcoClass        string           `json:"ecoClass"`
	EstimatedYearKG float64          `json:"estimatedYearKg"`
	ImpactBreakdown map[string]int   `json:"impactBreakdown"`
	Recommendations []Recommendation `json:"recommendations"`
	GeneratedAt     time.Time        `json:"generatedAt"`
}

func main() {
	port := os.Getenv("PORT")
	if strings.TrimSpace(port) == "" {
		port = "8080"
	}

	mux := http.NewServeMux()
	mux.HandleFunc("/api/v1/health", healthHandler)
	mux.HandleFunc("/api/v1/audit", auditHandler)

	log.Printf("Eco-audit API started on :%s", port)
	if err := http.ListenAndServe(":"+port, withCORS(mux)); err != nil {
		log.Fatal(err)
	}
}

func healthHandler(w http.ResponseWriter, _ *http.Request) {
	writeJSON(w, http.StatusOK, map[string]any{
		"status":  "ok",
		"service": "eco-audit-api",
		"time":    time.Now().UTC(),
	})
}

func auditHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		writeError(w, http.StatusMethodNotAllowed, "method not allowed")
		return
	}

	var payload AuditRequest
	decoder := json.NewDecoder(r.Body)
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(&payload); err != nil {
		writeError(w, http.StatusBadRequest, "invalid JSON payload")
		return
	}

	if strings.TrimSpace(payload.ApplicationName) == "" || strings.TrimSpace(payload.TargetURL) == "" {
		writeError(w, http.StatusBadRequest, "applicationName and targetUrl are required")
		return
	}

	response := calculateAudit(payload)
	writeJSON(w, http.StatusOK, response)
}

func calculateAudit(data AuditRequest) AuditResponse {
	score := 100.0

	bundlePenalty := clamp((data.BundleSizeKB-700)/30, 0, 20)
	requestsPenalty := clamp(float64(data.JsRequests-20)*0.8, 0, 12)
	imagePenalty := clamp(float64(data.UnoptimizedImages)*1.2, 0, 15)
	thirdPartyPenalty := clamp(float64(data.ThirdPartyScripts)*1.1, 0, 12)
	carbonPenalty := clamp(data.CarbonPerVisitGCO2*7.5, 0, 22)
	perfPenalty := clamp((80-data.LighthouseScore)*0.6, 0, 12)

	score -= bundlePenalty + requestsPenalty + imagePenalty + thirdPartyPenalty + carbonPenalty + perfPenalty

	if data.UsesLazyLoading {
		score += 4
	}
	if data.UsesCodeSplitting {
		score += 4
	}
	if data.UsesGreenHosting {
		score += 5
	}

	score = clamp(score, 0, 100)
	finalScore := int(math.Round(score))

	estimatedYear := round2(data.CarbonPerVisitGCO2 * 200000 / 1000)
	breakdown := map[string]int{
		"bundleEfficiency": int(math.Round(100 - bundlePenalty*3)),
		"imageEfficiency":  int(math.Round(100 - imagePenalty*4)),
		"scriptsEfficiency": int(math.Round(100 -
			(requestsPenalty+thirdPartyPenalty)*3)),
		"hostingEfficiency": ternaryInt(data.UsesGreenHosting, 95, 50),
	}

	recommendations := make([]Recommendation, 0, 6)
	if data.BundleSizeKB > 700 {
		recommendations = append(recommendations, Recommendation{
			Priority: "high",
			Title:    "Сократить размер JS-бандла",
			Details:  fmt.Sprintf("Текущий размер %.0f KB. Используйте tree-shaking, dynamic import и удалите неиспользуемые зависимости.", data.BundleSizeKB),
		})
	}
	if data.UnoptimizedImages > 0 {
		recommendations = append(recommendations, Recommendation{
			Priority: "high",
			Title:    "Оптимизировать изображения",
			Details:  "Переведите изображения в WebP/AVIF, включите responsive srcset и lazy-loading для контента ниже первого экрана.",
		})
	}
	if data.ThirdPartyScripts > 3 {
		recommendations = append(recommendations, Recommendation{
			Priority: "medium",
			Title:    "Сократить сторонние скрипты",
			Details:  "Каждый дополнительный vendor-скрипт повышает энергопотребление на стороне клиента и ухудшает Time to Interactive.",
		})
	}
	if !data.UsesCodeSplitting {
		recommendations = append(recommendations, Recommendation{
			Priority: "medium",
			Title:    "Включить code splitting",
			Details:  "Разделите роуты на чанки, чтобы уменьшить начальный объём загрузки и снизить углеродный след сессии.",
		})
	}
	if !data.UsesGreenHosting {
		recommendations = append(recommendations, Recommendation{
			Priority: "low",
			Title:    "Перейти на green hosting",
			Details:  "Размещение на дата-центрах с ВИЭ снижает косвенные выбросы при идентичной нагрузке.",
		})
	}
	if len(recommendations) == 0 {
		recommendations = append(recommendations, Recommendation{
			Priority: "low",
			Title:    "Поддерживать текущий уровень",
			Details:  "Система показывает высокий eco-score. Добавьте регулярный аудит в CI/CD раз в 2 недели.",
		})
	}

	return AuditResponse{
		ApplicationName: data.ApplicationName,
		TargetURL:       data.TargetURL,
		EcoScore:        finalScore,
		EcoClass:        toEcoClass(finalScore),
		EstimatedYearKG: estimatedYear,
		ImpactBreakdown: sanitizeBreakdown(breakdown),
		Recommendations: recommendations,
		GeneratedAt:     time.Now().UTC(),
	}
}

func toEcoClass(score int) string {
	switch {
	case score >= 90:
		return "A+"
	case score >= 80:
		return "A"
	case score >= 70:
		return "B"
	case score >= 60:
		return "C"
	case score >= 45:
		return "D"
	default:
		return "E"
	}
}

func sanitizeBreakdown(values map[string]int) map[string]int {
	result := make(map[string]int, len(values))
	for key, value := range values {
		result[key] = int(clamp(float64(value), 0, 100))
	}
	return result
}

func withCORS(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
		w.Header().Set("Access-Control-Allow-Methods", "GET,POST,OPTIONS")

		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}

		next.ServeHTTP(w, r)
	})
}

func writeError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]string{
		"error": message,
	})
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	if err := json.NewEncoder(w).Encode(payload); err != nil {
		http.Error(w, "failed to encode JSON", http.StatusInternalServerError)
	}
}

func clamp(value, minValue, maxValue float64) float64 {
	if value < minValue {
		return minValue
	}
	if value > maxValue {
		return maxValue
	}
	return value
}

func ternaryInt(condition bool, left, right int) int {
	if condition {
		return left
	}
	return right
}

func round2(value float64) float64 {
	return math.Round(value*100) / 100
}
