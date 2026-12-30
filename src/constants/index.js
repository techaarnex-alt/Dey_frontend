export const STORAGE_KEY = 'dey-pathology-workflow-v1';
export const CATALOGUE_VERSION = 2;

const LAB_ADDRESS = 'C-53 Highway Plaza, Udyan-II, Opp. Sardar Patel Dental College, Raebareli Road, Lucknow, Uttar Pradesh - 226025';

export const SAMPLE_TYPES = [
  'Blood',
  'Body Fluid',
  'Bone Marrow',
  'Cytology',
  'Other Specimens',
  'Pus / Discharge',
  'Semen',
  'Skin / Hair / Nail',
  'Sputum',
  'Stool',
  'Swab',
  'Tissue / Biopsy',
  'Urine',
];

export const DEFAULT_USER = {
  name: 'Super Administrator',
  username: 'admin',
  email: 'admin@example.com',
  role: 'administrator',
  laboratory: {
    name: 'Dr. Dey Pathology & X-Ray',
    code: 'DDP',
    address: LAB_ADDRESS,
    phones: ['9336270248', '9451904433', '7905418754'],
    email: 'deyamal635@gmail.com',
    medicalCertificate: 'CMEE26151811',
    authorisedSignatory: 'Dr. Kusum Goyal (Pathologist), DCP, DNB, Reg. No. 38078',
    registrationDetails: 'Registration No. RMEE2444890, valid 01/08/2026 to 31/07/2031, Chief Medical Officer, Lucknow',
    letterheadAssetUrl: '/dey-logo.png',
    watermarkAssetUrl: '/dey-logo.png',
    timezone: 'Asia/Kolkata',
    isActive: true,
  },
};

export const DEFAULT_DOCTORS = [];
export const TESTS = [];
export const TEST_GROUPS = [];

export const GROUP_CATEGORIES = {
  cbc: 'Haematology',
  diabetes: 'Biochemistry',
  lft: 'Biochemistry',
  rft: 'Biochemistry',
  lipid: 'Biochemistry',
  thyroid: 'Hormones',
  coagulation: 'Haematology',
  urine: 'Clinical Pathology',
  stool: 'Clinical Pathology',
  iron: 'Biochemistry',
  dengue: 'Serology',
  widal: 'Serology',
};

export const DEFAULT_LAB_PROFILE = {
  name: 'Dr. Dey Pathology & X-Ray',
  tagline: 'Pathology & X-Ray',
  address: LAB_ADDRESS,
  phones: ['9336270248', '9451904433', '7905418754'],
  email: 'deyamal635@gmail.com',
  certificateNumber: 'CMEE26151811',
  registrationAuthority: 'Registration No. RMEE2444890, valid 01/08/2026 to 31/07/2031, Chief Medical Officer, Lucknow',
  signatory: {
    name: 'Dr. Kusum Goyal',
    degrees: 'DCP, DNB',
    registration: 'Reg. No. 38078',
    designation: 'Pathologist',
  },
  timings: ['Mon to Sat : Open 8:00 a.m. to 8:00 p.m.', 'Sunday : Open 8:00 a.m. to 2:00 p.m.'],
  services: [
    'Biochemistry', 'Routine', 'Haematology', 'Bacteriology', 'Histopathology', 'Paracytology',
    'Serology', 'F.N.A.C.', 'Hormonal Assay', 'Cardiac, Renal Function',
    'Liver Function Test & Diabetic Profile', 'Urine', 'Stool Sputum & Semen', 'Bone Marrow',
    'E.C.G., Bed Side Sample Collection Facility (24 Hours)',
  ],
  authorisedSignatory: 'Dr. Kusum Goyal (Pathologist), DCP, DNB, Reg. No. 38078',
};
