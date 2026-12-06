# Data model gaps

| Existing | Keep / extend |
|---|---|
| `settings` (key/value/group) | add switches: `ads_enabled`, `sponsorships_display_enabled`, `commissions_enabled`, `payments_enabled` (all `0`) |
| `subscriptions` (pending/active/expired/cancelled) | add `past_due`; add `payment_reference`, `provider`, `is_test` |
| `payments` (bookings only) | keep as is; subscription payments get their own table or a morph (decision at phase 4) |
| `tournament_sponsors`, `tournament_partners` | add nullable `advertiser_id`, `starts_at`, `ends_at`, `agreed_amount`, `status` |
| `reports` (moderation) | add `escalated_at`, `assigned_to`; actions go into the audit log |
| `match_result_audits` | keep; the general `audit_logs` table is separate |

| New table | Main columns |
|---|---|
| `advertisers` | name, contact_name, phone, email (admin only), category, city, logo_path, links json, notes, status (active/archived), timestamps, soft deletes |
| `ad_placements` | key (unique, e.g. HOME_TOP_BANNER), name, description, surface (web/app/both), aspect, width, height, is_active, reference_price, price_unit, rules json |
| `ad_campaigns` | advertiser_id, placement_id, title, creative_path, target_url, starts_at, ends_at, timezone, city, agreed_price, status (draft/pending_review/approved/scheduled/active/paused/completed/rejected/cancelled), rejection_reason, frequency_cap, is_test, created_by, approved_by |
| `ad_events` | campaign_id, type (impression/click), user_id nullable, session_hash, surface, created_at; daily rollup table `ad_daily_stats` |
| `commission_rules` | applies_to (booking/tournament/…), kind (percent/fixed), value, cap, conditions json, is_active, effective_from |
| `audit_logs` | actor_id, action, auditable morph, before json, after json, ip, created_at |

Status names are checked against existing ones: `TournamentTeam` already has pending/registered/rejected/cancelled; the spec's registration statuses map onto these (NOT_STARTED = no row, SUBMITTED/UNDER_REVIEW = pending, APPROVED = registered). No duplicates are added.
