/**
 * Standardized HL7 FHIR R4 & SNOMED-CT / LOINC / ICD-10 Cardiac Terminology
 * Mapped cleanly to the 13 UCI Multi-Hospital Heart Disease clinical attributes (Zero PII).
 */

export const FHIR_PATHOLOGY_CATALOG = [
  {
    key: 'normal',
    label: 'Normal / No Coronary Stenosis',
    snomedCode: '17621005',
    snomedDisplay: 'Normal cardiac evaluation (finding)',
    icd10: 'Z03.8',
    loinc: '30746-2',
    fhirResource: 'DiagnosticReport',
  },
  {
    key: 'cad',
    label: 'Coronary Artery Disease (>50% Stenosis)',
    snomedCode: '53741008',
    snomedDisplay: 'Coronary arteriosclerosis (disorder)',
    icd10: 'I25.10',
    loinc: '45033-8',
    fhirResource: 'Condition',
  },
];

export const UCI_CARDIAC_FEATURES = [
  { key: 'age', label: 'Age (yrs)', min: 20, max: 90, step: 1, loinc: '30525-0' },
  { key: 'sex', label: 'Sex (1=Male, 0=Female)', min: 0, max: 1, step: 1, loinc: '76689-9' },
  { key: 'cp', label: 'Chest Pain Type (1–4)', min: 1, max: 4, step: 1, loinc: '56850-1' },
  { key: 'trestbps', label: 'Resting BP (mm Hg)', min: 80, max: 220, step: 1, loinc: '8480-6' },
  { key: 'chol', label: 'Serum Cholesterol (mg/dl)', min: 0, max: 600, step: 1, loinc: '2093-3' },
  { key: 'fbs', label: 'Fasting Blood Sugar > 120 (0/1)', min: 0, max: 1, step: 1, loinc: '1558-6' },
  { key: 'restecg', label: 'Resting ECG Result (0–2)', min: 0, max: 2, step: 1, loinc: '11524-6' },
  { key: 'thalach', label: 'Max Heart Rate (bpm)', min: 60, max: 210, step: 1, loinc: '8867-4' },
  { key: 'exang', label: 'Exercise Angina (0/1)', min: 0, max: 1, step: 1, loinc: '8663-7' },
  { key: 'oldpeak', label: 'ST Depression (oldpeak)', min: 0, max: 6.5, step: 0.1, loinc: '8660-3' },
  { key: 'slope', label: 'Peak ST Slope (1–3)', min: 1, max: 3, step: 1, loinc: '8662-9' },
  { key: 'ca', label: 'Major Vessels Colored (0–3)', min: 0, max: 3, step: 1, loinc: '39053-4' },
  { key: 'thal', label: 'Thalassemia (3=Normal,6=Fixed,7=Rev)', min: 3, max: 7, step: 1, loinc: '45033-8' },
];

// De-identified patient records directly from cleveland.data (real cohort rows) for Doctor inference
export const SAMPLE_CARDIAC_PATIENTS = {
  lowRisk: {
    label: 'Normal Baseline (cleveland.data Row #5, Target=0)',
    values: [41, 0, 2, 130, 204, 0, 2, 172, 0, 1.4, 1, 0, 3],
  },
  elevatedRisk: {
    label: 'CAD Positive (cleveland.data Row #3, Target=1)',
    values: [67, 1, 4, 120, 229, 0, 2, 129, 1, 2.6, 2, 2, 7],
  },
};

export function validateHfrId(hfrId) {
  return /^(UCI-CARD|IN-HFR)-[A-Z]{2}-\d{4}$/i.test(String(hfrId || '').trim());
}

export function validateHprId(hprId) {
  return /^(IN-HPR-[A-Z0-9-]{4,16}|\d{2}-\d{4}-\d{4}-\d{4})$/i.test(String(hprId || '').trim());
}
