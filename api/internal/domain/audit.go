package domain

import (
	"context"
	"time"
)

type AuditEntry struct {
	ID           int64             `json:"id"`
	UserID       string            `json:"user_id"`
	Action       string            `json:"action"`
	ResourceType string            `json:"resource_type"`
	ResourceID   string            `json:"resource_id"`
	Details      map[string]string `json:"details,omitempty"`
	IPAddress    string            `json:"ip_address,omitempty"`
	UserAgent    string            `json:"user_agent,omitempty"`
	CreatedAt    time.Time         `json:"created_at"`
}

// AuditListFilter narrows AuditRepository.List (ALD-001: 期間、操作カテゴ
// リ、操作者、対象リソースでのフィルタリング). Zero-value fields impose no
// restriction on that axis. Cursor/Limit follow the same keyset-pagination
// convention as the other List*Cursor repository methods (domain.Cursor);
// callers fetch Limit+1 rows and trim the lookahead row themselves
// (server.BuildPaginationMeta), so List does not return a next-cursor.
type AuditListFilter struct {
	ResourceType string
	ResourceID   string
	UserID       string
	// ActionCategory groups entries by ResourceTypesForCategory below
	// (the audit design §1), rather than filtering on Action directly.
	// It holds a code from AuditActionCategories; callers normalize input first.
	ActionCategory string
	Since          *time.Time
	Until          *time.Time
	Cursor         *Cursor
	Limit          int
}

type AuditRepository interface {
	Create(ctx context.Context, entry *AuditEntry) error
	List(ctx context.Context, filter AuditListFilter) ([]AuditEntry, error)
}

// Audit action categories accepted by ALD-001's action_category filter. They
// are query-time groupings over resource_type and are never persisted.
const (
	AuditCategoryAuth           = "auth"
	AuditCategoryCustomerData   = "customer_data"
	AuditCategoryRuleManagement = "rule_management"
	AuditCategoryAlertCase      = "alert_case"
	AuditCategorySTR            = "str"
	AuditCategoryWhitelist      = "whitelist"
	AuditCategoryAdmin          = "admin"
)

// AuditCategoryLegacySupportedUntil is the earliest date the deprecated
// Japanese category values may stop being accepted. It keeps them for at least
// the twelve-month contract-stability window.
const AuditCategoryLegacySupportedUntil = "2028-01-31"

// auditActionCategories pairs each category code with the resource_type
// values auditMiddleware's resolveResource records for it, and with the
// deprecated value the filter accepted before the codes existed. resource_type
// values not listed here have no category (category filtering excludes them).
var auditActionCategories = []struct {
	code          string
	legacy        string
	resourceTypes []string
}{
	{AuditCategoryAuth, "認証", []string{"auth", "session"}},
	{AuditCategoryCustomerData, "顧客データ", []string{"customers"}},
	{AuditCategoryRuleManagement, "ルール管理", []string{"rules", "rule_definitions"}},
	{AuditCategoryAlertCase, "アラート・ケース", []string{"alerts", "cases"}},
	{AuditCategorySTR, "STR", []string{"reports"}},
	{AuditCategoryWhitelist, "ホワイトリスト", []string{"whitelist"}},
	{AuditCategoryAdmin, "管理操作", []string{"admin", "apikeys", "users", "retention_policy", "webhooks", "webhook_dlq"}},
}

// AuditActionCategories returns the supported category codes.
func AuditActionCategories() []string {
	codes := make([]string, 0, len(auditActionCategories))
	for _, c := range auditActionCategories {
		codes = append(codes, c.code)
	}
	return codes
}

// DeprecatedAuditActionCategories returns the legacy category values that are
// still accepted, in the same order as AuditActionCategories.
func DeprecatedAuditActionCategories() []string {
	values := make([]string, 0, len(auditActionCategories))
	for _, c := range auditActionCategories {
		values = append(values, c.legacy)
	}
	return values
}

// NormalizeAuditActionCategory maps a category code or its deprecated value to
// the code. ok is false for anything else, so callers can reject a value that
// would otherwise filter out every entry and read as "nothing was recorded".
func NormalizeAuditActionCategory(value string) (code string, ok bool) {
	for _, c := range auditActionCategories {
		if value == c.code || value == c.legacy {
			return c.code, true
		}
	}
	return "", false
}

// ResourceTypesForCategory returns the resource_type values belonging to a
// category code (the audit design §1), or nil for an empty/unrecognized one.
func ResourceTypesForCategory(category string) []string {
	for _, c := range auditActionCategories {
		if category == c.code {
			return c.resourceTypes
		}
	}
	return nil
}
