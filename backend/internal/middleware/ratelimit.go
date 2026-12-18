package middleware

import (
	"net/http"
	"sync"
	"time"
)

type rateLimiter struct {
	mu       sync.Mutex
	requests map[string][]time.Time
}

var limiter = &rateLimiter{requests: map[string][]time.Time{}}

func RateLimit(limit int, window time.Duration) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			key := r.RemoteAddr
			limiter.mu.Lock()

			cutoff := time.Now().Add(-window)
			entries := limiter.requests[key]
			filtered := entries[:0]
			for _, ts := range entries {
				if ts.After(cutoff) {
					filtered = append(filtered, ts)
				}
			}
			if len(filtered) >= limit {
				limiter.requests[key] = filtered
				limiter.mu.Unlock()
				http.Error(w, "rate limit exceeded", http.StatusTooManyRequests)
				return
			}
			filtered = append(filtered, time.Now())
			limiter.requests[key] = filtered
			// Release before serving so slow handlers don't block every other request.
			limiter.mu.Unlock()
			next.ServeHTTP(w, r)
		})
	}
}
