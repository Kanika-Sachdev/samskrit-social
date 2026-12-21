# Scheduled tasks

> **21 Dec 2026, evening:** the live tasks are trig_01XX9He7Z6Skfa3o8H2RFW4f (Friday build) and trig_01Kb9dFofu8YEnK6hfbE2Gzj (Monday schedule), created from the Project chat in the Default environment. Their prompts now clone the repo fresh, add a weekly Reel row (posted by hand, never scheduled) and read rows A2:J9. The prompts below are the first version, kept for reference.

Two cloud scheduled tasks run the machine. Both must be created from a Claude Code session that uses the **Default** cloud environment with this repo attached, because that environment carries the Postiz network secret, `POSTIZ_API_URL`, and the allowlist for samskritsamhita.org and cdn.samskritsamhita.org. Tasks created from a chat inside the claude.ai Project run elsewhere and cannot reach Postiz.

Approvals sheet: Google Sheet `17WuYBidBJdbdBFYfc-heqlbKGnHGpAKEPbswWdSDe8s` ("Samskrit Samhita social approvals"). Tab `Template` (sheetId 0) has the layout: `Date | Day | Format | Ref | Preview | Caption | Link | Approve | Note | Scheduled` in A:J, checkboxes in H, rows 2 to 40.

People and addresses for notifications live in `config/people.json` (`{"sachin": "...", "kanika": "..."}`). If the file is missing, the tasks skip the email and only write the report.

---

## Task 1: Friday build

- **Name:** `SS social: Friday build`
- **Schedule:** `CRON_TZ=Asia/Kolkata 49 17 * * 5` (Friday 17:49 IST)
- **Permissions:** auto
- **Prompt:**

```
You run the weekly build for Samskrit Samhita's social media. Never print any key, token or Authorization header value. Do not publish anything; this task only prepares the week.

1. In the samskrit-social repo (Kanika-Sachdev/samskrit-social), run: git pull --ff-only origin main; npm ci; npm install -g postiz@2.1.0.
2. MONDAY = the date of the coming Monday in YYYY-MM-DD (today is Friday in Asia/Kolkata; add 3 days).
3. Run: node scripts/build-week.js --monday $MONDAY --history history.json
   It reads the live site, renders the posts, uploads the images to Postiz and writes out/$MONDAY/plan.json and out/$MONDAY/sheet-rows.json. If it fails, retry once; if it fails again, stop and write the error into the report (step 7).
4. Copy the outputs into the repo: mkdir -p plans/$MONDAY && cp out/$MONDAY/plan.json out/$MONDAY/sheet-rows.json plans/$MONDAY/
5. Approvals sheet (Google Sheets connector, spreadsheet 17WuYBidBJdbdBFYfc-heqlbKGnHGpAKEPbswWdSDe8s):
   a. If a tab named $MONDAY does not exist, create it by duplicating the Template tab (sheetId 0) with a batchUpdate duplicateSheet request, newSheetName = $MONDAY, insertSheetIndex 0.
   b. Write the rows from plans/$MONDAY/sheet-rows.json into '$MONDAY'!A2:J8 with valueInputOption USER_ENTERED (column E holds =IMAGE(...) formulas; column H must stay FALSE so Kanika ticks it herself).
6. Commit and push: git add plans/$MONDAY && git commit -m "Plan $MONDAY" && git push origin main.
7. Write reports/$MONDAY-build.md in the repo (what was planned, one line per row: date, format, ref; any warnings or errors) and commit and push it too.
8. If config/people.json exists and has a "kanika" address, send one short email with the Gmail connector to kanika (cc sachin): subject "Social posts for week of $MONDAY are ready to tick", body: the sheet link https://docs.google.com/spreadsheets/d/17WuYBidBJdbdBFYfc-heqlbKGnHGpAKEPbswWdSDe8s, the tab name, the seven rows (date, ref), and "Tick Approve for the ones that may go out; anything unticked by Sunday night stays unposted. Monday 09:41 the ticked ones are scheduled." No em dashes. If the file is missing, skip this step.
Finish with a two-line summary.
```

---

## Task 2: Monday schedule

- **Name:** `SS social: Monday schedule`
- **Schedule:** `CRON_TZ=Asia/Kolkata 41 9 * * 1` (Monday 09:41 IST)
- **Permissions:** auto
- **Prompt:**

```
You schedule the approved social posts for Samskrit Samhita. Never print any key, token or Authorization header value. Only rows Kanika ticked may be scheduled.

1. In the samskrit-social repo (Kanika-Sachdev/samskrit-social), run: git pull --ff-only origin main; npm ci; npm install -g postiz@2.1.0.
2. MONDAY = today's date in Asia/Kolkata as YYYY-MM-DD. The plan is plans/$MONDAY/plan.json. If it does not exist, stop and write a report saying so (step 6).
3. Read the approvals: Google Sheets connector, spreadsheet 17WuYBidBJdbdBFYfc-heqlbKGnHGpAKEPbswWdSDe8s, range '$MONDAY'!A2:J8. APPROVED = the Date values (column A) of rows whose Approve (column H) is TRUE. If none are TRUE, schedule nothing and say so in the report.
4. Run: node scripts/schedule-week.js --plan plans/$MONDAY/plan.json --approved <APPROVED as comma-separated dates> --live
   It creates the posts in Postiz for 14:00 UTC (19:30 IST) on each approved date on Instagram, Facebook, Threads and Pinterest. Capture the JSON it prints.
5. Write back to the sheet: for each row, column J (Scheduled) = "scheduled: <post ids>" or "not ticked" or the error text, using update_values on '$MONDAY'!J2:J8.
6. Record history and report: node scripts/update-history.js --plan plans/$MONDAY/plan.json --approved <same dates> --history history.json; write reports/$MONDAY-schedule.md (rows scheduled with post ids, rows left, errors); then git add history.json reports && git commit -m "Scheduled $MONDAY" && git push origin main.
7. If config/people.json exists, email sachin (Gmail connector) a short summary: how many rows went out, any errors, and the Postiz calendar link https://postiz.samskritsamhita.org/launches. No em dashes.
Finish with a two-line summary.
```

---

## Notes

- Posts go out at 19:30 IST. Change `--time` in the Monday prompt to move it.
- To pull a verse forever, add its nodeId to `history.json` `excluded`.
- To change how often a book comes up, edit `config/demand.json` weights.
- First build: Friday 25 Dec 2026 for the week of Monday 28 Dec 2026.
