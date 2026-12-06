# Kulb Foundation — Enterprise Blood Bank & Humanitarian Welfare Web App (v18)

## Included Files
- `index.html`: Complete Public Portal + Admin Portal with custom **Kulb Foundation** logo, Executive Team showcase (`#sec-team`), Achievements, Affiliated Hospitals/NGOs, and mandatory Terms & Conditions consent checkboxes across all forms.
- `assets/kulb-logo.svg`: High-resolution vector logo for Kulb Foundation (crimson-gold humanitarian shield, blood drop with ECG lifeline pulse, and gold star crest).
- `js/db.js`: Database-first state management with live Supabase REST sync (`pullFromSupabase` / `syncAllTablesToSupabase`), permanent credential persistence, and seeded leadership team.
- `js/app.js`: Full Public & Admin renderers, including Admin CRUD + Allow/Block controls for Team Members, Achievements, Affiliations, Blood Appeals, Blood Requests, Donors, and Events.
- `sql/team_members.sql`: Standalone SQL script to create and seed the `team_members` table in Supabase.
- `sql/new_tables_only.sql`: Combined SQL script for the new tables (`achievements`, `affiliations`, `system_settings`, and `team_members`).
- `sql/schema.sql`: Complete 11-table PostgreSQL/Supabase schema.
