-- schema.sql: 7 tables (users, companies, job_drives, eligibility_rules, student_profiles, applications, interview_rounds) + CHECK/UNIQUE guards + RESTRICT vs CASCADE + 5 indexes.

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  email TEXT NOT NULL COLLATE NOCASE UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('placement_officer', 'recruiter', 'student')),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS companies (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE CHECK (length(trim(name)) > 0),
  industry TEXT NOT NULL CHECK (length(trim(industry)) > 0),
  website TEXT,
  recruiter_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_by INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS job_drives (
  id INTEGER PRIMARY KEY,
  company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE RESTRICT,
  title TEXT NOT NULL CHECK (length(trim(title)) > 0),
  role_title TEXT NOT NULL CHECK (length(trim(role_title)) > 0),
  description TEXT NOT NULL,
  package_lpa REAL NOT NULL CHECK (package_lpa >= 0),
  deadline TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open'
    CHECK (status IN ('draft', 'open', 'closed')),
  created_by INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS eligibility_rules (
  id INTEGER PRIMARY KEY,
  drive_id INTEGER NOT NULL UNIQUE REFERENCES job_drives(id) ON DELETE CASCADE,
  min_cgpa REAL NOT NULL CHECK (min_cgpa BETWEEN 0 AND 10),
  allowed_branches TEXT NOT NULL DEFAULT '[]'
    CHECK (json_valid(allowed_branches)),
  max_backlogs INTEGER CHECK (
    max_backlogs IS NULL OR
    (max_backlogs >= 0 AND max_backlogs = CAST(max_backlogs AS INTEGER))
  ),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS student_profiles (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  branch TEXT NOT NULL CHECK (length(trim(branch)) > 0),
  cgpa REAL NOT NULL CHECK (cgpa BETWEEN 0 AND 10),
  graduation_year INTEGER NOT NULL CHECK (
    graduation_year BETWEEN 2000 AND 2200 AND
    graduation_year = CAST(graduation_year AS INTEGER)
  ),
  backlogs INTEGER NOT NULL DEFAULT 0 CHECK (
    backlogs >= 0 AND backlogs = CAST(backlogs AS INTEGER)
  ),
  resume_path TEXT,
  resume_uploaded_at TEXT,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS applications (
  id INTEGER PRIMARY KEY,
  drive_id INTEGER NOT NULL REFERENCES job_drives(id) ON DELETE CASCADE,
  student_id INTEGER NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'applied'
    CHECK (status IN ('applied', 'shortlisted', 'rejected', 'withdrawn')),
  applied_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (drive_id, student_id)
);

CREATE TABLE IF NOT EXISTS interview_rounds (
  id INTEGER PRIMARY KEY,
  application_id INTEGER NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  round_number INTEGER NOT NULL CHECK (
    round_number > 0 AND round_number = CAST(round_number AS INTEGER)
  ),
  round_name TEXT NOT NULL CHECK (length(trim(round_name)) > 0),
  scheduled_at TEXT,
  status TEXT NOT NULL DEFAULT 'scheduled'
    CHECK (status IN ('scheduled', 'passed', 'failed', 'cancelled')),
  feedback TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (application_id, round_number)
);

CREATE INDEX IF NOT EXISTS idx_drives_company_deadline
  ON job_drives(company_id, deadline);
CREATE INDEX IF NOT EXISTS idx_drives_status
  ON job_drives(status);
CREATE INDEX IF NOT EXISTS idx_applications_drive_status
  ON applications(drive_id, status);
CREATE INDEX IF NOT EXISTS idx_applications_student
  ON applications(student_id);
CREATE INDEX IF NOT EXISTS idx_interview_rounds_application
  ON interview_rounds(application_id, round_number);
