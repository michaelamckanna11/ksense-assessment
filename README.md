# ksense-assessment

This repository contains a script `ksense-assessment.js` that fetches patient data from the Ksense API, analyzes patient risk based on blood pressure, temperature, and age, and submits the assessment results.

## Features
- Fetches all patients with pagination and retry logic (exponential backoff for rate limits and server errors).
- Analyzes patients for high risk (total score >= 4), fever (temperature >= 99.6°F), and data quality issues.
- Submits results to the API.
- Uses environment variables for configuration (loaded via `dotenv`).
- ESM module (requires Node.js 18+ for global `fetch`).

## Environment Variables
Set these in a `.env` file (copy from `.env.example`):

- `KSENSE_API_KEY` (required): Your API key for the Ksense assessment API.
- `KSENSE_BASE_URL` (optional): Base URL for the API. Default: `https://assessment.ksensetech.com/api`.
- `MAX_RETRIES` (optional): Number of retry attempts for failed requests. Default: `5`.

## Running the Script

1. Install dependencies: `npm install`
2. Set up your `.env` file with your API key.
3. Run: `node ksense-assessment.js`

### Example Tests
See `ksense-assessment.test.js` for comprehensive unit tests covering parsing functions and patient analysis.

Run tests: `npm test`

## Notes
- The script uses Node's built-in `fetch` (Node 18+). No external fetch library needed.
- Risk scoring: BP (0-3), Temp (0-2), Age (0-2); high risk if total >= 4.