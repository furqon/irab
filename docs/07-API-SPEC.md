# 07-API-SPEC.md

# API Specification (v1)

## Authentication
POST /api/v1/auth/login
POST /api/v1/auth/logout
POST /api/v1/auth/refresh
GET  /api/v1/me

## Sentence Analysis
POST /api/v1/analyze
GET  /api/v1/analysis/{id}
POST /api/v1/analyze/batch

## Morphology
POST /api/v1/morphology
GET /api/v1/morphology/{token}

## I'rab
POST /api/v1/irab
GET /api/v1/irab/{analysisId}
POST /api/v1/irab/explain

## Knowledge Base
GET /api/v1/rules
GET /api/v1/wazan
GET /api/v1/amil
GET /api/v1/examples

## Search
GET /api/v1/search?q=

## Admin
CRUD /users
CRUD /roles
CRUD /grammar-rules
CRUD /datasets

## Sample Response
{
  "token":"المسجد",
  "lemma":"مسجد",
  "root":"سجد",
  "case":"Majrur",
  "reason":"Preceded by حرف الجر"
}
