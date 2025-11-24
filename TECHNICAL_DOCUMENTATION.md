# Video KYC Platform - Technical Documentation

## Table of Contents
1. [Project Overview](#project-overview)
2. [System Architecture](#system-architecture)
3. [Technology Stack](#technology-stack)
4. [Database Schema](#database-schema)
5. [Authentication & Authorization](#authentication--authorization)
6. [User Roles & Permissions](#user-roles--permissions)
7. [Core Workflows](#core-workflows)
8. [API & Backend Structure](#api--backend-structure)
9. [Frontend Architecture](#frontend-architecture)
10. [Storage & File Management](#storage--file-management)
11. [Real-time Features](#real-time-features)
12. [Security Considerations](#security-considerations)
13. [Deployment & Configuration](#deployment--configuration)
14. [Development Guide](#development-guide)

---

## Project Overview

### Purpose
The Video KYC Platform is a comprehensive identity verification system that enables remote customer verification through video calls, document validation, AI-powered face matching, and real-time questionnaire administration. The platform serves financial institutions, telecom providers, and any organization requiring secure identity verification.

### Key Features
- **Multi-role Access**: Customer portal, Agent console, Admin dashboard
- **Video KYC Calls**: WebRTC-based real-time video communication with recording
- **Document Verification**: Upload and validate ID documents (National ID, Passport, Driver's License, Proof of Address)
- **AI Face Verification**: Liveness detection and face matching using Lovable AI Gateway
- **Real-time Questionnaire**: Agent-to-customer synchronized Q&A during verification
- **Geo-location Capture**: GPS-based location verification with map display
- **Appointment Booking**: Self-service scheduling with real-time agent availability
- **Call Recording**: Automatic video call recording and secure storage
- **Risk Scoring**: Automated risk assessment based on verification checks
- **Audit Trail**: Complete activity logging and case history

### Core Verification Workflow States
```
Registered → Documents Uploaded → Appointment Booked → In Progress → Completed/Approved/Rejected
```

---

## System Architecture

```mermaid
graph TB
    subgraph "Client Layer"
        A[React + TypeScript Frontend]
        B[Tailwind CSS + shadcn/ui]
        C[TanStack Query]
    end
    
    subgraph "Authentication"
        D[Supabase Auth]
        E[JWT Tokens]
        F[Role-Based Access Control]
    end
    
    subgraph "Application Layer"
        G[Customer Portal]
        H[Agent Console]
        I[Admin Dashboard]
    end
    
    subgraph "Backend Services - Lovable Cloud"
        J[Supabase PostgreSQL Database]
        K[Supabase Edge Functions]
        L[Supabase Realtime Engine]
        M[Supabase Storage]
    end
    
    subgraph "External Services"
        N[Lovable AI Gateway]
        O[WebRTC STUN/TURN Servers]
    end
    
    A --> C
    A --> B
    C --> D
    D --> E
    E --> F
    F --> G
    F --> H
    F --> I
    
    G --> J
    H --> J
    I --> J
    
    G --> K
    H --> K
    I --> K
    
    G --> L
    H --> L
    
    G --> M
    H --> M
    
    K --> N
    
    G --> O
    H --> O
    
    style A fill:#2563eb
    style D fill:#10b981
    style J fill:#f59e0b
    style N fill:#ef4444
```

### Architecture Layers

#### 1. **Client Layer**
- Single-page application (SPA) built with React 18 and TypeScript
- Tailwind CSS with custom design system using semantic tokens
- shadcn/ui component library for consistent UI
- TanStack Query for server state management and caching

#### 2. **Authentication Layer**
- Supabase Auth for user authentication
- JWT-based session management with secure httpOnly cookies
- Role-based access control (RBAC) with four distinct roles
- 30-minute session timeout on inactivity
- Protected routes enforcing role-specific access

#### 3. **Application Layer**
- **Customer Portal**: Document upload, appointment booking, video calls
- **Agent Console**: Case management, verification tools, schedule management
- **Admin Dashboard**: User management, system configuration, analytics

#### 4. **Backend Services (Lovable Cloud)**
- PostgreSQL database with Row-Level Security (RLS)
- Edge Functions for serverless backend logic
- Realtime engine for live updates and synchronization
- Storage buckets for documents and call recordings

#### 5. **External Services**
- Lovable AI Gateway for face verification (Gemini/GPT-5 models)
- WebRTC infrastructure for peer-to-peer video communication

---

## Technology Stack

### Frontend
| Technology | Version | Purpose |
|------------|---------|---------|
| React | 18.3.1 | UI framework |
| TypeScript | Latest | Type safety |
| Vite | Latest | Build tool and dev server |
| Tailwind CSS | Latest | Utility-first CSS framework |
| shadcn/ui | Latest | Component library |
| TanStack Query | 5.83.0 | Server state management |
| React Router | 6.30.1 | Client-side routing |
| React Hook Form | 7.61.1 | Form management |
| Zod | 3.25.76 | Schema validation |
| Lucide React | 0.462.0 | Icon library |

### Backend (Lovable Cloud / Supabase)
| Technology | Purpose |
|------------|---------|
| PostgreSQL | Relational database |
| Supabase Auth | Authentication service |
| Supabase Storage | File storage |
| Supabase Edge Functions | Serverless functions (Deno runtime) |
| Supabase Realtime | WebSocket-based real-time updates |

### AI & Video
| Technology | Purpose |
|------------|---------|
| Lovable AI Gateway | Face verification, liveness detection |
| WebRTC | Real-time video communication |
| MediaRecorder API | Call recording |

### Development Tools
| Tool | Purpose |
|------|---------|
| ESLint | Code linting |
| TypeScript | Static type checking |
| Git | Version control |

---

## Database Schema

### Entity Relationship Diagram

```mermaid
erDiagram
    profiles ||--o{ verification_cases : "creates"
    profiles ||--o{ user_roles : "has"
    profiles ||--o{ agent_schedules : "defines"
    profiles ||--|| agent_settings : "configures"
    
    verification_cases ||--o{ documents : "contains"
    verification_cases ||--o{ questionnaire_responses : "has"
    verification_cases ||--o{ verification_checks : "undergoes"
    verification_cases ||--|| call_recordings : "recorded"
    
    profiles {
        uuid id PK
        uuid user_id FK "References auth.users"
        string email
        string full_name
        string phone
        string avatar_url
        timestamp created_at
        timestamp updated_at
    }
    
    user_roles {
        uuid id PK
        uuid user_id FK
        enum role "customer|agent|supervisor|admin"
        timestamp created_at
    }
    
    verification_cases {
        uuid id PK
        uuid customer_id FK "References profiles.user_id"
        uuid agent_id FK "References profiles.user_id"
        string application_id "Unique KYC-YYYY-XXXXXX"
        string status "pending|in-progress|completed|approved|rejected"
        timestamp scheduled_at
        timestamp started_at
        timestamp completed_at
        integer face_match_score "0-100"
        integer liveness_score "0-100"
        integer document_authenticity_score
        string decision "approved|rejected|escalated"
        string risk_level "low|medium|high"
        string rejection_reason
        string agent_notes
        string location_latitude
        string location_longitude
        string location_address
        boolean location_verified
        timestamp created_at
        timestamp updated_at
    }
    
    documents {
        uuid id PK
        uuid case_id FK
        string document_type "national_id|passport|drivers_license|proof_of_address"
        string file_name
        string file_path "Storage path"
        string mime_type
        integer file_size "Bytes"
        string status "pending|verified|rejected"
        string verification_notes
        timestamp uploaded_at
        timestamp verified_at
    }
    
    call_recordings {
        uuid id PK
        uuid case_id FK
        string recording_path "Storage path"
        integer duration_seconds
        integer file_size "Bytes"
        timestamp started_at
        timestamp ended_at
        timestamp created_at
    }
    
    questionnaire_responses {
        uuid id PK
        uuid case_id FK
        string question_id
        string question_text
        string question_type "yes_no|multiple_choice|text|rating"
        text answer
        timestamp created_at
        timestamp answered_at
    }
    
    verification_checks {
        uuid id PK
        uuid case_id FK
        string check_type "face_match|liveness|document_authenticity|location"
        string status "pending|passed|failed"
        string result
        integer score "0-100"
        jsonb details
        timestamp checked_at
    }
    
    agent_schedules {
        uuid id PK
        uuid agent_id FK
        integer day_of_week "0=Sunday through 6=Saturday"
        time start_time
        time end_time
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }
    
    agent_settings {
        uuid id PK
        uuid agent_id FK
        integer slot_duration "Minutes: 15|30|60"
        integer max_bookings_per_day
        integer max_bookings_per_slot
        integer break_duration "Minutes"
        boolean is_accepting_bookings
        timestamp created_at
        timestamp updated_at
    }
```

### Table Descriptions

#### **profiles**
Stores extended user profile information for all user types. Automatically created when a user signs up via the `handle_new_user()` trigger.

#### **user_roles**
Maps users to their roles using the `app_role` enum. Users can have multiple roles, but the application prioritizes the highest privilege role (admin > supervisor > agent > customer).

#### **verification_cases**
Central table tracking the entire verification lifecycle. Links customers to agents and stores all verification metadata including scores, decisions, and location data.

#### **documents**
Stores metadata for uploaded identity documents. The actual files are stored in Supabase Storage under the `documents` bucket.

#### **call_recordings**
Tracks video call recordings with metadata. Actual video files stored in the `call-recordings` storage bucket.

#### **questionnaire_responses**
Stores Q&A exchanges during verification calls. Agents can send questions in real-time, and customer answers are saved here.

#### **verification_checks**
Records individual verification check results (face matching, liveness, document authenticity, location verification) with scores and detailed results.

#### **agent_schedules**
Defines agent working hours per day of the week. Agents can set different schedules for each day.

#### **agent_settings**
Configures agent-specific settings like slot duration, maximum bookings, and whether they're accepting new appointments.

---

## Authentication & Authorization

### Authentication Flow

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant AuthContext
    participant Supabase Auth
    participant Database
    
    User->>Frontend: Enter credentials
    Frontend->>AuthContext: signIn(email, password)
    AuthContext->>Supabase Auth: auth.signInWithPassword()
    Supabase Auth->>Supabase Auth: Verify credentials
    Supabase Auth-->>AuthContext: JWT Token + User Object
    
    AuthContext->>Database: SELECT * FROM user_roles WHERE user_id = ?
    Database-->>AuthContext: roles[] returned
    
    AuthContext->>AuthContext: Prioritize role (admin > agent > customer)
    AuthContext-->>Frontend: { user, userRole }
    
    Frontend->>Frontend: Navigate to role-specific dashboard
    
    Note over Frontend,Database: Session persists via JWT in localStorage
    Note over Frontend,Database: Auto-logout after 30 min inactivity
```

### Sign Up Process

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant AuthContext
    participant Supabase Auth
    participant Trigger as handle_new_user()
    participant Database
    
    User->>Frontend: Submit signup form
    Frontend->>AuthContext: signUp(email, password, fullName, phone)
    AuthContext->>Supabase Auth: auth.signUp() with metadata
    Supabase Auth->>Database: INSERT INTO auth.users
    
    Database->>Trigger: AFTER INSERT trigger fires
    Trigger->>Database: INSERT INTO profiles (user_id, full_name, email, phone)
    Trigger->>Database: INSERT INTO user_roles (user_id, role='customer')
    
    Supabase Auth-->>AuthContext: Success + JWT
    AuthContext-->>Frontend: Authentication complete
    Frontend->>Frontend: Navigate to customer dashboard
```

### Authorization (RBAC)

The application implements Role-Based Access Control using the `ProtectedRoute` component:

```typescript
<ProtectedRoute allowedRoles={['agent', 'admin']}>
  <AgentDashboard />
</ProtectedRoute>
```

### JWT Token Management
- Tokens stored in `localStorage` via Supabase client
- Automatic token refresh handled by Supabase SDK
- 30-minute inactivity timeout implemented in `AuthContext`
- Tokens include user metadata but NOT role information (roles fetched from database)

### Session Security
- httpOnly cookies for enhanced security (configured in Supabase client)
- `persistSession: true` for session persistence across browser refreshes
- `autoRefreshToken: true` for seamless token renewal

---

## User Roles & Permissions

### Role Hierarchy

```
┌─────────────┐
│    Admin    │  Full system access, user management, configuration
└──────┬──────┘
       │
┌──────▼──────┐
│ Supervisor  │  Case review, agent oversight, escalation handling
└──────┬──────┘
       │
┌──────▼──────┐
│    Agent    │  Verification calls, case management, schedule control
└──────┬──────┘
       │
┌──────▼──────┐
│  Customer   │  Document upload, appointment booking, video calls
└─────────────┘
```

### Role Permissions Matrix

| Feature | Customer | Agent | Supervisor | Admin |
|---------|----------|-------|------------|-------|
| View own profile | ✅ | ✅ | ✅ | ✅ |
| Create verification case | ✅ | ❌ | ❌ | ❌ |
| Upload documents | ✅ | ❌ | ❌ | ❌ |
| Book appointments | ✅ | ❌ | ❌ | ❌ |
| Join video call (customer) | ✅ | ❌ | ❌ | ❌ |
| View all cases | ❌ | ✅ | ✅ | ✅ |
| Join video call (agent) | ❌ | ✅ | ✅ | ✅ |
| Update case decision | ❌ | ✅ | ✅ | ✅ |
| Manage own schedule | ❌ | ✅ | ✅ | ✅ |
| View call recordings | Own only | All | All | All |
| View agent profiles | Public info | All details | All details | All details |
| Manage agents | ❌ | ❌ | ❌ | ✅ |
| System configuration | ❌ | ❌ | ❌ | ✅ |
| User role assignment | ❌ | ❌ | ❌ | ✅ |

### Database-Level Security (RLS Policies)

#### profiles table
```sql
-- Users can view their own profile
CREATE POLICY "Users can view their own profile"
ON profiles FOR SELECT
USING (auth.uid() = user_id);

-- Agents can view all profiles
CREATE POLICY "Agents can view all profiles"
ON profiles FOR SELECT
USING (is_agent_or_admin(auth.uid()));

-- Anyone can view agent profiles (for booking)
CREATE POLICY "Anyone can view agent profiles"
ON profiles FOR SELECT
USING (user_id IN (
  SELECT user_id FROM user_roles WHERE role = 'agent'
));
```

#### verification_cases table
```sql
-- Customers can view their own cases
CREATE POLICY "Customers can view their own cases"
ON verification_cases FOR SELECT
USING (auth.uid() = customer_id);

-- Agents can view all cases
CREATE POLICY "Agents can view all cases"
ON verification_cases FOR SELECT
USING (is_agent_or_admin(auth.uid()));
```

---

## Core Workflows

### 1. Customer Verification Workflow

```mermaid
flowchart TD
    A[Customer Registration] --> B[Create Account]
    B --> C[Auto-create Profile + customer Role]
    C --> D[Login to Customer Portal]
    
    D --> E{Has Verification Case?}
    E -->|No| F[Create Verification Case]
    E -->|Yes| G[View Case Status]
    
    F --> G
    G --> H[Upload Documents]
    H --> I[Upload National ID]
    I --> J[Upload Proof of Address]
    J --> K[Upload Additional Docs]
    
    K --> L[Book Appointment]
    L --> M[Select Date & Time]
    M --> N[Choose Available Agent]
    N --> O[Confirm Booking]
    
    O --> P[Wait for Scheduled Time]
    P --> Q[Join Video Call]
    Q --> R[System Starts Recording]
    R --> S[Agent Reviews Documents]
    S --> T[Face Verification]
    T --> U[Answer Questionnaire]
    U --> V[Location Verification]
    
    V --> W{Agent Decision}
    W -->|Approved| X[Case Approved]
    W -->|Rejected| Y[Case Rejected]
    W -->|Escalated| Z[Forward to Supervisor]
    
    X --> AA[Recording Saved]
    Y --> AA
    Z --> AA
    AA --> AB[Receive Notification]
    AB --> AC[View Final Report]
```

### 2. Agent Verification Workflow

```mermaid
flowchart TD
    A[Agent Login] --> B{Authentication}
    B -->|Success| C[Agent Dashboard]
    B -->|Fail| A
    
    C --> D[View Today's Schedule]
    C --> E[Manage Availability]
    C --> F[View Case History]
    
    D --> G{Active Calls Available?}
    G -->|Yes| H[View Active Call Details]
    G -->|No| I[Wait for Customer]
    
    H --> J[Join Video Call]
    J --> K[Verify Customer Identity]
    K --> L[Review Uploaded Documents]
    
    L --> M[Check Document 1: ID]
    M --> N{ID Valid?}
    N -->|Yes| O[Check Document 2: Address Proof]
    N -->|No| P[Mark Document Rejected]
    
    O --> Q{Address Valid?}
    Q -->|Yes| R[Initiate Face Verification]
    Q -->|No| P
    
    R --> S[Request Liveness Check]
    S --> T[Capture Live Photo]
    T --> U[AI Face Match with ID]
    U --> V{Match Score > 85%?}
    
    V -->|Yes| W[Send Questionnaire]
    V -->|No| X[Request Retry or Reject]
    
    W --> Y[Ask Security Questions]
    Y --> Z[Record Customer Answers]
    Z --> AA[Verify Location]
    
    AA --> AB{Location Matches?}
    AB -->|Yes| AC[Calculate Risk Score]
    AB -->|No| AD[Flag Location Mismatch]
    
    AC --> AE{Risk Assessment}
    AE -->|Low Risk| AF[Approve Case]
    AE -->|Medium Risk| AG[Approve with Notes]
    AE -->|High Risk| AH[Reject or Escalate]
    
    AF --> AI[Save Recording & Documents]
    AG --> AI
    AH --> AI
    P --> AI
    X --> AI
    
    AI --> AJ[Update Case Status]
    AJ --> AK[Send Customer Notification]
    AK --> AL[End Call]
```

### 3. Appointment Booking System

```mermaid
flowchart LR
    A[Customer Opens Booking] --> B[Select Preferred Date]
    B --> C[Fetch Agent Schedules from DB]
    
    C --> D[Query agent_schedules Table]
    D --> E[Query agent_settings Table]
    E --> F[Query Existing Bookings]
    
    F --> G[Calculate Available Slots]
    G --> H{Slots Available?}
    
    H -->|Yes| I[Display Available Times]
    H -->|No| J[Show 'No Slots' Message]
    
    I --> K{Multiple Agents Available?}
    K -->|Yes| L[Show Agent Selector]
    K -->|No| M[Auto-Select Single Agent]
    
    L --> N[Customer Picks Agent]
    N --> O[Create/Update verification_cases]
    M --> O
    
    O --> P[Set scheduled_at Field]
    P --> Q[Set agent_id Field]
    Q --> R[Generate Booking Confirmation]
    R --> S[Display Booking ID]
    S --> T[Send Email/SMS Notification]
    
    J --> U[Try Different Date]
    U --> B
```

**Booking Logic Details:**
1. **Availability Calculation**: 
   - Start with agent's `agent_schedules` (working hours per day)
   - Apply `agent_settings` (slot duration, max bookings per slot, break duration)
   - Subtract existing bookings from `verification_cases`
   - Return available time slots

2. **Real-time Synchronization**:
   - Booking page subscribes to `postgres_changes` on `agent_schedules`, `agent_settings`, and `verification_cases`
   - Any changes trigger immediate re-calculation of available slots
   - Prevents double-booking and shows live availability

### 4. Video Call & Recording Flow

```mermaid
sequenceDiagram
    participant Customer
    participant CustomerUI as Customer VideoCall Page
    participant AgentUI as Agent VideoCall Page
    participant Agent
    participant WebRTC
    participant Realtime as Supabase Realtime
    participant Storage as Supabase Storage
    participant DB as Database
    
    Customer->>CustomerUI: Join Video Call
    CustomerUI->>WebRTC: Start local media stream (camera/mic)
    CustomerUI->>DB: UPDATE verification_cases SET status='in-progress', started_at=NOW()
    
    DB->>Realtime: Broadcast case status change
    Realtime->>AgentUI: Notify agent of active call
    
    CustomerUI->>Realtime: Send WebRTC Offer (signaling)
    Agent->>AgentUI: Join Active Call
    
    Realtime->>AgentUI: Deliver Offer
    AgentUI->>WebRTC: Create WebRTC Answer
    AgentUI->>Realtime: Send Answer back
    
    Realtime->>CustomerUI: Deliver Answer
    
    CustomerUI->>Realtime: Exchange ICE candidates
    AgentUI->>Realtime: Exchange ICE candidates
    
    WebRTC-->>CustomerUI: P2P Connection Established
    WebRTC-->>AgentUI: P2P Connection Established
    
    CustomerUI->>CustomerUI: Start MediaRecorder (video + audio)
    
    Note over CustomerUI,AgentUI: Live video call in progress
    
    loop During Call
        Agent->>AgentUI: Review documents
        Agent->>AgentUI: Trigger face verification
        AgentUI->>DB: INSERT INTO verification_checks
        Agent->>AgentUI: Send questionnaire questions
        AgentUI->>Realtime: Broadcast question to customer
        Realtime->>CustomerUI: Display question
        Customer->>CustomerUI: Submit answer
        CustomerUI->>DB: INSERT INTO questionnaire_responses
    end
    
    Agent->>AgentUI: Make Decision (Approve/Reject)
    AgentUI->>DB: UPDATE verification_cases SET decision, risk_level
    
    Customer->>CustomerUI: End Call
    CustomerUI->>CustomerUI: Stop MediaRecorder
    CustomerUI->>CustomerUI: Get recorded Blob
    
    CustomerUI->>Storage: Upload video file to 'call-recordings' bucket
    Storage-->>CustomerUI: Return file path
    
    CustomerUI->>DB: INSERT INTO call_recordings (case_id, recording_path, duration, file_size)
    CustomerUI->>DB: UPDATE verification_cases SET status='completed', completed_at=NOW()
    
    DB->>Realtime: Broadcast completion
    Realtime->>AgentUI: Update agent dashboard
    
    CustomerUI->>Customer: Show call ended confirmation
```

**Recording Implementation:**
- Uses browser `MediaRecorder` API
- Records customer's local stream (includes both sides of conversation)
- Stores chunks in memory during call
- On call end: combines chunks into Blob, uploads to Supabase Storage
- Metadata saved to `call_recordings` table with duration and file size

### 5. Real-time Questionnaire Synchronization

```mermaid
sequenceDiagram
    participant Agent
    participant AgentUI as Agent Console
    participant Realtime as Supabase Realtime
    participant CustomerUI as Customer Portal
    participant Customer
    participant DB as Database
    
    Agent->>AgentUI: Select question from list
    AgentUI->>Realtime: Broadcast question via channel
    
    Note over Realtime: Channel: case-{caseId}
    
    Realtime->>CustomerUI: Deliver question in real-time
    CustomerUI->>Customer: Display question on screen
    
    Customer->>CustomerUI: Type/Select answer
    CustomerUI->>DB: INSERT INTO questionnaire_responses
    
    DB->>Realtime: Broadcast new response (postgres_changes)
    Realtime->>AgentUI: Update agent's view with answer
    
    AgentUI->>Agent: Show customer's answer
    
    Agent->>AgentUI: Review answer
    Agent->>AgentUI: Ask follow-up question (conditional logic)
    AgentUI->>Realtime: Broadcast follow-up
    Realtime->>CustomerUI: Display follow-up
    
    loop Until Questionnaire Complete
        Customer->>CustomerUI: Answer next question
        CustomerUI->>DB: Save response
        DB->>Realtime: Notify agent
    end
```

### 6. Agent Schedule Management

```mermaid
flowchart TD
    A[Agent Opens Schedule Page] --> B[View Current Settings]
    B --> C{Modify Settings?}
    
    C -->|Working Hours| D[Select Day of Week]
    D --> E[Set Start Time]
    E --> F[Set End Time]
    F --> G[Toggle Active/Inactive]
    G --> H[Save to agent_schedules]
    
    C -->|Slot Configuration| I[Select Slot Duration]
    I --> J[Set Max Bookings per Day]
    J --> K[Set Max Bookings per Slot]
    K --> L[Set Break Duration]
    L --> M[Save to agent_settings]
    
    C -->|Booking Acceptance| N[Toggle is_accepting_bookings]
    N --> M
    
    H --> O[Update Database]
    M --> O
    O --> P[Broadcast Change via Realtime]
    
    P --> Q[Customer Booking Pages Subscribe]
    Q --> R[Re-fetch Available Slots]
    R --> S[Update UI in Real-time]
    
    S --> T{Customer Viewing Booking?}
    T -->|Yes| U[Instantly See Updated Availability]
    T -->|No| V[Change Ready for Next View]
```

---

## API & Backend Structure

### Supabase Edge Functions

#### 1. **face-verification**
**Path:** `supabase/functions/face-verification/index.ts`

**Purpose:** AI-powered face verification using Lovable AI Gateway

**Authentication:** Required (JWT)

**Request:**
```typescript
POST /face-verification
Content-Type: application/json

{
  "liveImage": "base64_encoded_image_data",
  "documentImage": "base64_encoded_image_data",
  "checkType": "liveness" | "match"
}
```

**Response:**
```typescript
{
  "success": true,
  "score": 92,  // 0-100
  "result": "pass" | "fail",
  "details": {
    "livenessConfidence": 0.95,
    "faceMatchConfidence": 0.92
  }
}
```

**Implementation:**
- Uses `LOVABLE_API_KEY` environment variable
- Calls Lovable AI Gateway (supports Gemini & GPT-5 models)
- For `liveness`: Detects if image is from a real person (not photo/screen)
- For `match`: Compares live photo against document photo
- Returns confidence scores and pass/fail determination

**CORS:** Enabled for browser access

### Database Functions

#### has_role(user_id UUID, role app_role) → boolean
Checks if a user has a specific role.

```sql
SELECT has_role(auth.uid(), 'agent'::app_role);
```

#### is_agent_or_admin(user_id UUID) → boolean
Checks if user has agent, supervisor, or admin role (used in RLS policies).

```sql
SELECT is_agent_or_admin(auth.uid());
```

#### handle_new_user() → trigger
Automatically creates profile and assigns 'customer' role on user signup.

```sql
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE handle_new_user();
```

### Supabase Client Usage

**Frontend Import:**
```typescript
import { supabase } from "@/integrations/supabase/client";
```

**Query Example:**
```typescript
const { data, error } = await supabase
  .from('verification_cases')
  .select('*, profiles(*), documents(*)')
  .eq('id', caseId)
  .single();
```

**Real-time Subscription:**
```typescript
const channel = supabase
  .channel('case-updates')
  .on('postgres_changes', {
    event: 'UPDATE',
    schema: 'public',
    table: 'verification_cases',
    filter: `id=eq.${caseId}`
  }, (payload) => {
    console.log('Case updated:', payload);
  })
  .subscribe();
```

---

## Frontend Architecture

### Project Structure

```
src/
├── components/
│   ├── ui/                          # shadcn/ui components (40+ components)
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── dialog.tsx
│   │   └── ...
│   ├── FaceVerification.tsx         # AI face capture & verification
│   ├── CreateVerificationCase.tsx   # Customer case creation
│   ├── NavLink.tsx                  # Navigation link component
│   └── ProtectedRoute.tsx           # RBAC route wrapper
│
├── pages/
│   ├── Landing.tsx                  # Public landing page
│   ├── NotFound.tsx                 # 404 page
│   │
│   ├── customer/
│   │   ├── Dashboard.tsx            # Customer home with status overview
│   │   ├── Documents.tsx            # Document upload interface
│   │   ├── Booking.tsx              # Appointment scheduling
│   │   ├── OTPVerify.tsx            # OTP verification (if needed)
│   │   └── VideoCall.tsx            # Customer video call interface
│   │
│   ├── agent/
│   │   ├── Dashboard.tsx            # Agent home with active calls
│   │   ├── Cases.tsx                # Case list view
│   │   ├── CaseDetails.tsx          # Detailed case view
│   │   ├── Schedule.tsx             # Agent schedule management
│   │   └── VideoCall.tsx            # Agent video call interface
│   │
│   └── admin/
│       └── AgentManagement.tsx      # User & agent management
│
├── hooks/                           # Custom React hooks
│   ├── use-mobile.tsx               # Mobile detection
│   ├── use-toast.ts                 # Toast notifications
│   ├── useAgentDashboard.ts         # Agent dashboard data
│   ├── useAgentManagement.ts        # Agent CRUD operations
│   ├── useBooking.ts                # Booking availability logic
│   ├── useCallRecording.ts          # Video recording management
│   ├── useCaseDetails.ts            # Fetch case with relations
│   ├── useDocumentUpload.ts         # Document upload logic
│   ├── useRealtimeAgentUpdates.ts   # Real-time agent data sync
│   ├── useRealtimeVerificationCase.ts # Real-time case updates
│   ├── useVerificationCase.ts       # Customer case queries
│   └── useWebRTCSignaling.ts        # WebRTC connection management
│
├── contexts/
│   └── AuthContext.tsx              # Global auth state & role management
│
├── integrations/
│   └── supabase/
│       ├── client.ts                # Supabase client instance
│       └── types.ts                 # Auto-generated TypeScript types
│
├── utils/
│   ├── WebRTCConnection.ts          # WebRTC connection class
│   └── utils.ts                     # General utilities (cn, etc.)
│
├── lib/
│   └── utils.ts                     # Library utilities
│
├── App.tsx                          # Main app with routing
├── main.tsx                         # App entry point
└── index.css                        # Global styles & design tokens
```

### Key Custom Hooks

#### useVerificationCase()
```typescript
const { data: verificationCase, isLoading } = useVerificationCase();
```
Fetches customer's verification case with documents.

#### useBooking(selectedDate, selectedAgent)
```typescript
const { availableSlots, bookedSlots } = useBooking(date, agentId);
```
Calculates available appointment slots with real-time updates.

#### useCaseDetails(caseId)
```typescript
const { data: caseData } = useCaseDetails(caseId);
```
Fetches complete case details including customer profile, documents, responses, and checks.

#### useCallRecording(caseId)
```typescript
const { startRecording, stopRecording, isRecording } = useCallRecording(caseId);
```
Manages MediaRecorder lifecycle and uploads recordings.

#### useWebRTCSignaling(caseId, remoteUserId)
```typescript
const { 
  localStream, 
  remoteStream, 
  startCall, 
  endCall, 
  toggleVideo, 
  toggleAudio 
} = useWebRTCSignaling(caseId, remoteUserId);
```
Handles WebRTC connection setup and signaling via Supabase Realtime.

### Routing Structure

```typescript
<Routes>
  {/* Public Routes */}
  <Route path="/" element={<Landing />} />
  <Route path="/login" element={<CustomerLogin />} />
  <Route path="/agent/login" element={<AgentLogin />} />
  <Route path="/agent/signup" element={<AgentSignup />} />
  
  {/* Customer Routes */}
  <Route path="/customer" element={<ProtectedRoute allowedRoles={['customer']} />}>
    <Route path="dashboard" element={<CustomerDashboard />} />
    <Route path="documents" element={<Documents />} />
    <Route path="booking" element={<Booking />} />
    <Route path="video-call/:caseId" element={<CustomerVideoCall />} />
  </Route>
  
  {/* Agent Routes */}
  <Route path="/agent" element={<ProtectedRoute allowedRoles={['agent', 'admin']} />}>
    <Route path="dashboard" element={<AgentDashboard />} />
    <Route path="cases" element={<Cases />} />
    <Route path="cases/:caseId" element={<CaseDetails />} />
    <Route path="schedule" element={<Schedule />} />
    <Route path="video-call/:caseId" element={<AgentVideoCall />} />
  </Route>
  
  {/* Admin Routes */}
  <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']} />}>
    <Route path="agents" element={<AgentManagement />} />
  </Route>
  
  <Route path="*" element={<NotFound />} />
</Routes>
```

### Design System

**CSS Variables (src/index.css):**
```css
:root {
  --background: 0 0% 100%;
  --foreground: 222.2 84% 4.9%;
  --primary: 221.2 83.2% 53.3%;
  --primary-foreground: 210 40% 98%;
  --secondary: 210 40% 96.1%;
  --muted: 210 40% 96.1%;
  --accent: 210 40% 96.1%;
  --destructive: 0 84.2% 60.2%;
  /* ... more tokens */
}
```

**Tailwind Configuration (tailwind.config.ts):**
- Extends with custom colors mapped to CSS variables
- All colors use HSL format for consistency
- Dark mode support via class strategy

---

## Storage & File Management

### Storage Buckets

#### 1. **documents**
**Purpose:** Store customer identity documents

**Configuration:**
- Public: No (requires authentication)
- Max file size: 5MB per file
- Allowed types: JPG, PNG, PDF

**Path Structure:**
```
documents/
  └── {case_id}/
      ├── national_id_front.jpg
      ├── national_id_back.jpg
      ├── passport.jpg
      └── proof_of_address.pdf
```

**RLS Policies:**
```sql
-- Customers can upload to their own case folders
CREATE POLICY "Customers can upload their own documents"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'documents'
  AND EXISTS (
    SELECT 1 FROM verification_cases
    WHERE id::text = (storage.foldername(name))[1]
    AND customer_id = auth.uid()
  )
);

-- Agents can view all documents
CREATE POLICY "Agents can view all documents"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'documents'
  AND is_agent_or_admin(auth.uid())
);
```

#### 2. **call-recordings**
**Purpose:** Store video call recordings

**Configuration:**
- Public: No
- Max file size: No limit (managed by application)
- Allowed types: webm, mp4

**Path Structure:**
```
call-recordings/
  └── {case_id}/
      └── recording_{timestamp}.webm
```

**RLS Policies:**
```sql
-- System can upload recordings
CREATE POLICY "System can upload call recordings"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'call-recordings'
  AND auth.uid() IS NOT NULL
);

-- Agents can view recordings
CREATE POLICY "Agents can view call recordings"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'call-recordings'
  AND auth.uid() IN (
    SELECT user_id FROM user_roles WHERE role IN ('agent', 'admin')
  )
);
```

### File Upload Implementation

**Document Upload (Customer):**
```typescript
const uploadDocument = async (file: File, caseId: string, documentType: string) => {
  const fileName = `${documentType}_${Date.now()}.${file.name.split('.').pop()}`;
  const filePath = `${caseId}/${fileName}`;
  
  const { error: uploadError } = await supabase.storage
    .from('documents')
    .upload(filePath, file);
  
  if (uploadError) throw uploadError;
  
  const { error: dbError } = await supabase
    .from('documents')
    .insert({
      case_id: caseId,
      document_type: documentType,
      file_name: file.name,
      file_path: filePath,
      mime_type: file.type,
      file_size: file.size,
      status: 'pending'
    });
  
  if (dbError) throw dbError;
};
```

**Recording Upload (System):**
```typescript
const uploadRecording = async (blob: Blob, caseId: string, duration: number) => {
  const fileName = `recording_${Date.now()}.webm`;
  const filePath = `${caseId}/${fileName}`;
  
  const { error: uploadError } = await supabase.storage
    .from('call-recordings')
    .upload(filePath, blob);
  
  if (uploadError) throw uploadError;
  
  const { error: dbError } = await supabase
    .from('call_recordings')
    .insert({
      case_id: caseId,
      recording_path: filePath,
      duration_seconds: duration,
      file_size: blob.size,
      started_at: startTime,
      ended_at: new Date().toISOString()
    });
  
  if (dbError) throw dbError;
};
```

---

## Real-time Features

### Supabase Realtime Channels

#### 1. **Case Status Updates**
```typescript
const channel = supabase
  .channel(`case-${caseId}`)
  .on('postgres_changes', {
    event: 'UPDATE',
    schema: 'public',
    table: 'verification_cases',
    filter: `id=eq.${caseId}`
  }, (payload) => {
    // Update UI with new case status
    setCaseStatus(payload.new.status);
  })
  .subscribe();
```

**Use Cases:**
- Customer sees when agent joins call
- Agent sees when customer completes actions
- Both parties see status changes instantly

#### 2. **Booking Availability Sync**
```typescript
const bookingChannel = supabase
  .channel('booking-updates')
  .on('postgres_changes', {
    event: '*',
    schema: 'public',
    table: 'agent_schedules'
  }, () => {
    // Recalculate available slots
    refetchAvailability();
  })
  .on('postgres_changes', {
    event: '*',
    schema: 'public',
    table: 'agent_settings'
  }, () => {
    refetchAvailability();
  })
  .on('postgres_changes', {
    event: 'INSERT',
    schema: 'public',
    table: 'verification_cases'
  }, () => {
    // New booking made, update availability
    refetchAvailability();
  })
  .subscribe();
```

**Use Cases:**
- Agent updates schedule → Customer booking page updates instantly
- Customer books slot → Other customers see it's no longer available
- Agent toggles booking acceptance → Reflects immediately

#### 3. **WebRTC Signaling**
```typescript
const signalingChannel = supabase
  .channel(`webrtc-${caseId}`)
  .on('broadcast', { event: 'offer' }, ({ payload }) => {
    handleOffer(payload.offer);
  })
  .on('broadcast', { event: 'answer' }, ({ payload }) => {
    handleAnswer(payload.answer);
  })
  .on('broadcast', { event: 'ice-candidate' }, ({ payload }) => {
    handleIceCandidate(payload.candidate);
  })
  .subscribe();
```

**Use Cases:**
- Establish peer-to-peer video connection
- Exchange WebRTC session descriptions
- Share ICE candidates for NAT traversal

#### 4. **Questionnaire Real-time Sync**
```typescript
const questionnaireChannel = supabase
  .channel(`questionnaire-${caseId}`)
  .on('broadcast', { event: 'new-question' }, ({ payload }) => {
    displayQuestion(payload.question);
  })
  .subscribe();

// Agent sends question
questionnaireChannel.send({
  type: 'broadcast',
  event: 'new-question',
  payload: { question: questionData }
});

// Customer response saved to DB, agent sees via postgres_changes
```

### Real-time Architecture

```mermaid
graph TB
    subgraph "Client A - Customer"
        A1[React Component]
        A2[Supabase Client]
    end
    
    subgraph "Client B - Agent"
        B1[React Component]
        B2[Supabase Client]
    end
    
    subgraph "Supabase Realtime Server"
        C1[WebSocket Server]
        C2[Postgres Replication]
        C3[Broadcast Channel]
    end
    
    subgraph "Database"
        D1[PostgreSQL]
    end
    
    A1 --> A2
    A2 <-->|WebSocket| C1
    
    B1 --> B2
    B2 <-->|WebSocket| C1
    
    C1 --> C2
    C1 --> C3
    
    C2 <--> D1
    
    A2 -.->|DB Write| D1
    D1 -.->|Change Event| C2
    C2 -.->|Notify| B2
    
    A2 -->|Broadcast| C3
    C3 -->|Deliver| B2
```

---

## Security Considerations

### 1. **Row-Level Security (RLS)**
All tables have RLS enabled with specific policies:
- Customers can only access their own data
- Agents can access all verification data
- Admins have full access
- Public endpoints limited to agent profile listings

### 2. **Authentication Security**
- JWT tokens with automatic refresh
- Session timeout after 30 minutes of inactivity
- Secure token storage in localStorage (httpOnly cookies in production)
- Password hashing handled by Supabase Auth (bcrypt)

### 3. **File Upload Security**
- File type validation on client and server
- Max file size limits (5MB for documents)
- Authenticated uploads only
- Storage bucket policies prevent unauthorized access
- Files stored with case-specific folder structure

### 4. **API Security**
- All Edge Functions require authentication
- CORS configured for specific origins
- Rate limiting handled by Supabase
- Environment variables for secrets (LOVABLE_API_KEY)

### 5. **WebRTC Security**
- Peer-to-peer connection reduces server load
- Media streams encrypted by default (DTLS-SRTP)
- Signaling secured via Supabase Realtime authentication
- No media data stored on servers (direct P2P)

### 6. **Database Security**
- Security definer functions for role checks
- Prepared statements prevent SQL injection
- Database connection pooling
- Encrypted connections (SSL/TLS)

### 7. **Frontend Security**
- Input validation with Zod schemas
- XSS protection via React's automatic escaping
- CSRF protection via JWT tokens
- Content Security Policy headers

### 8. **Data Privacy**
- Personal data encrypted at rest
- Call recordings accessible only to authorized personnel
- Document access restricted by RLS
- Audit trail for all data access

### Security Checklist for Production
- [ ] Enable httpOnly cookies for tokens
- [ ] Configure Content Security Policy
- [ ] Set up rate limiting on Edge Functions
- [ ] Enable database backups
- [ ] Implement audit logging
- [ ] Configure CORS for specific domains only
- [ ] Review and test all RLS policies
- [ ] Scan dependencies for vulnerabilities
- [ ] Enable database SSL enforcement
- [ ] Set up monitoring and alerting

---

## Deployment & Configuration

### Environment Variables

**Required Variables:**
```env
# Supabase Configuration (Auto-configured by Lovable Cloud)
VITE_SUPABASE_URL=https://xhqhqquoczynxvgclzoo.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=eyJhbGci...
VITE_SUPABASE_PROJECT_ID=xhqhqquoczynxvgclzoo

# AI Configuration (Pre-configured)
LOVABLE_API_KEY=<auto-provisioned>

# Optional
VITE_APP_NAME=VideoKYC Platform
VITE_APP_VERSION=1.0.0
```

### Deployment Steps

#### 1. **Frontend Deployment**
The frontend is automatically deployed by Lovable:
- Click "Publish" button in Lovable editor
- Automatic build and deployment to staging URL
- Custom domain configuration available in Settings

#### 2. **Backend Deployment**
Edge Functions and database migrations deploy automatically:
- Edge Functions deploy on every code push
- Database migrations execute immediately when approved
- No manual deployment required

#### 3. **Database Setup**
Database is pre-configured via migrations:
```bash
# Migrations are in supabase/migrations/
# Applied automatically by Lovable Cloud
```

#### 4. **Storage Buckets**
Buckets created via migrations:
- `documents` bucket
- `call-recordings` bucket

### Configuration Files

#### supabase/config.toml
```toml
project_id = "xhqhqquoczynxvgclzoo"

[functions.face-verification]
verify_jwt = true
```

#### vite.config.ts
```typescript
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
```

### Production Checklist

- [ ] Configure custom domain in Lovable Settings
- [ ] Review and test all RLS policies
- [ ] Test authentication flows (signup, login, logout)
- [ ] Verify file upload limits and types
- [ ] Test video call functionality across browsers
- [ ] Verify real-time updates work correctly
- [ ] Check mobile responsiveness
- [ ] Set up error monitoring (Sentry, etc.)
- [ ] Configure backup strategy for database
- [ ] Test role-based access control
- [ ] Verify AI face verification accuracy
- [ ] Load test booking system
- [ ] Review security headers
- [ ] Set up analytics tracking
- [ ] Create admin accounts
- [ ] Document API endpoints
- [ ] Train agents on platform usage

---

## Development Guide

### Prerequisites
- Node.js 18+ or Bun
- Git
- Modern browser (Chrome, Firefox, Safari)
- Lovable Cloud account

### Installation

1. **Clone Repository**
```bash
git clone <repository-url>
cd video-kyc-platform
```

2. **Install Dependencies**
```bash
npm install
# or
bun install
```

3. **Environment Setup**
The `.env` file is auto-configured by Lovable Cloud. No manual setup needed.

4. **Start Development Server**
```bash
npm run dev
# or
bun run dev
```

Application runs at `http://localhost:5173`

### Development Workflow

#### Creating a New Feature
1. Identify required database changes (if any)
2. Create migration if needed (approved via Lovable UI)
3. Create necessary components/hooks
4. Implement frontend logic with TypeScript
5. Add RLS policies for new tables
6. Test with multiple user roles
7. Commit and push changes

#### Database Migrations
```sql
-- Example migration
CREATE TABLE new_table (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE new_table ENABLE ROW LEVEL SECURITY;

CREATE POLICY "policy_name"
ON new_table FOR SELECT
USING (auth.uid() = user_id);
```

#### Testing Edge Functions Locally
Edge Functions deploy automatically. Test via:
1. Deploy code
2. Use network inspector to debug requests
3. Check Edge Function logs in Lovable Cloud UI

### Common Development Tasks

#### Add New Document Type
1. Update `documents` table (add to allowed types)
2. Update document upload component
3. Add validation logic
4. Update agent document review UI

#### Add New User Role
1. Add role to `app_role` enum via migration
2. Update `ProtectedRoute` allowed roles
3. Create role-specific dashboard
4. Add RLS policies for new role
5. Update authentication context

#### Modify Booking Slot Logic
1. Update `useBooking` hook calculation
2. Adjust agent settings if needed
3. Test real-time synchronization
4. Verify no double-booking possible

### Debugging Tips

#### Database Queries
```typescript
// Enable query logging
const { data, error } = await supabase
  .from('table')
  .select('*')
  .eq('id', id);

console.log('Query result:', { data, error });
```

#### Real-time Issues
```typescript
// Check channel status
channel.on('system', {}, (payload) => {
  console.log('Realtime status:', payload);
});
```

#### WebRTC Problems
```typescript
// Log connection state
webrtcConnection.onConnectionStateChange((state) => {
  console.log('WebRTC state:', state);
});

// Check ICE candidates
webrtcConnection.onIceCandidate((candidate) => {
  console.log('ICE candidate:', candidate);
});
```

### Code Style Guidelines

#### TypeScript
- Use strict type checking
- Avoid `any` type
- Define interfaces for complex objects
- Use type inference where obvious

#### React Components
- Functional components only
- Use hooks for state management
- Extract custom hooks for reusable logic
- Keep components focused and small

#### Naming Conventions
- Components: `PascalCase` (e.g., `CustomerDashboard.tsx`)
- Hooks: `camelCase` with `use` prefix (e.g., `useBooking.ts`)
- Utilities: `camelCase` (e.g., `formatDate.ts`)
- Types/Interfaces: `PascalCase` (e.g., `VerificationCase`)

#### File Organization
```
feature/
  ├── components/
  │   └── FeatureComponent.tsx
  ├── hooks/
  │   └── useFeature.ts
  └── types/
      └── feature.types.ts
```

### Performance Optimization

#### Database Queries
- Use `select('*')` sparingly, specify needed columns
- Add indexes for frequently queried columns
- Use pagination for large datasets
- Cache queries with TanStack Query

#### Real-time Subscriptions
- Unsubscribe from channels on component unmount
- Use filters to reduce unnecessary updates
- Batch multiple channel subscriptions when possible

#### File Uploads
- Show upload progress
- Implement retry logic for failed uploads
- Compress images before upload
- Use lazy loading for document previews

---

## Appendix

### Glossary
- **VKYC**: Video Know Your Customer - remote identity verification via video
- **RLS**: Row-Level Security - database-level access control
- **RBAC**: Role-Based Access Control - permission system based on user roles
- **WebRTC**: Web Real-Time Communication - browser API for video/audio calls
- **P2P**: Peer-to-Peer - direct connection between two clients
- **ICE**: Interactive Connectivity Establishment - NAT traversal protocol
- **STUN**: Session Traversal Utilities for NAT - helps discover public IP
- **JWT**: JSON Web Token - authentication token format

### Useful Links
- [Supabase Documentation](https://supabase.com/docs)
- [React Documentation](https://react.dev)
- [TanStack Query](https://tanstack.com/query/latest)
- [WebRTC API](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API)
- [shadcn/ui Components](https://ui.shadcn.com/)

### Support & Contact
For technical support or questions about this platform:
- Review this documentation
- Check Lovable Cloud dashboard for logs
- Test with different user roles
- Verify RLS policies in database

---

**Document Version:** 1.0  
**Last Updated:** 2025-01-24  
**Maintained By:** Development Team