import 'dotenv/config';

const API_KEY = process.env.KSENSE_API_KEY;
const BASE_URL = process.env.KSENSE_BASE_URL;
const MAX_RETRIES = parseInt(process.env.MAX_RETRIES) || 5;

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function fetchWithRetry(url, options = {}, retries = MAX_RETRIES) {
    for (let attempt = 0; attempt <= retries; attempt++) {
        try {
            const res = await fetch(url, options);

            if (res.ok) return res;

            if (res.status === 429 || res.status >= 500) {
                const backoff = Math.pow(2, attempt) * 500 + Math.floor(Math.random() * 200);
                console.warn(`Request to ${url} returned ${res.status}. Backing off ${backoff}ms (attempt ${attempt + 1}/${retries + 1})`);
                await sleep(backoff);
                continue;
            }

            const text = await res.text().catch(() => '<unreadable body>');
            throw new Error(`HTTP ${res.status} ${res.statusText} - ${text}`);
        } catch (err) {
            if (attempt === retries) {
                throw new Error(`Failed to fetch ${url} after ${retries} retries: ${err.message}`);
            }
            const backoff = Math.pow(2, attempt) * 500 + Math.floor(Math.random() * 200);
            console.warn(`Fetch error for ${url} (attempt ${attempt + 1}/${retries + 1}): ${err.message}. Retrying in ${backoff}ms`);
            await sleep(backoff);
        }
    }
    throw new Error(`Failed to fetch ${url} after ${retries} retries`);
}

async function fetchAllPatients() {
    let page = 1;
    let patients = [];
    let hasNext = true;

    while (hasNext) {
        const url = `${BASE_URL}/patients?page=${page}&limit=20`;
        const res = await fetchWithRetry(url, { headers: { 'x-api-key': API_KEY } });
        const data = await res.json();

        if (data?.data) patients.push(...data.data);
        hasNext = data?.pagination?.hasNext || false;
        page++;
    }

    return patients;
}


function parseBP(bpString) {
    if (!bpString || !bpString.includes('/')) return null;
    const [sysStr, diaStr] = bpString.split('/');
    const systolic = parseInt(sysStr);
    const diastolic = parseInt(diaStr);
    if (isNaN(systolic) || isNaN(diastolic)) return null;

    if (systolic >= 140 || diastolic >= 90) return 3;
    if ((systolic >= 130 && systolic <= 139) || (diastolic >= 80 && diastolic <= 89)) return 2;
    if (systolic >= 120 && systolic <= 129 && diastolic < 80) return 1;
    if (systolic < 120 && diastolic < 80) return 0;
    return null;
}

function parseTemp(temp) {
    if (typeof temp !== 'number') return null;
    if (temp <= 99.5) return 0;
    if (temp >= 99.6 && temp <= 100.9) return 1;
    if (temp >= 101) return 2;
    return null;
}

function parseAge(age) {
    const a = parseInt(age);
    if (isNaN(a)) return null;
    if (a >= 40 && a <= 65) return 1;
    if (a > 65) return 2;
    return 0;
}

function analyzePatients(patients) {
    const highRisk = [];
    const fever = [];
    const dataIssues = [];

    patients.forEach(p => {
        const bp = parseBP(p.blood_pressure);
        const temp = parseTemp(p.temperature);
        const age = parseAge(p.age);
        const bpScore = bp ?? 0;
        const tempScore = temp ?? 0;
        const ageScore = age ?? 0;

        const totalRisk = bpScore + tempScore + ageScore;

        if (totalRisk >= 4) highRisk.push(p.patient_id);
        if (tempScore >= 1) fever.push(p.patient_id);
        if (bp === null || temp === null || age === null) dataIssues.push(p.patient_id);
    });

    return { highRisk, fever, dataIssues };
}

async function submitAssessment(lists) {
    const res = await fetchWithRetry(`${BASE_URL}/submit-assessment`, {
        method: 'POST',
        headers: {
            'x-api-key': API_KEY,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            high_risk_patients: lists.highRisk,
            fever_patients: lists.fever,
            data_quality_issues: lists.dataIssues,
        }),
    });

    try {
        return await res.json();
    } catch (err) {
        const txt = await res.text().catch(() => '<unreadable body>');
        throw new Error(`Submission failed with status ${res.status}: ${txt}`);
    }
}

// Main function
async function main() {
    const patients = await fetchAllPatients();
    const lists = analyzePatients(patients);

    const result = await submitAssessment(lists);
    return result;
}

if (import.meta.url === `file://${process.argv[1]}`) {
    main().catch(err => console.error(err));
}

export { parseBP, parseTemp, parseAge, analyzePatients };
