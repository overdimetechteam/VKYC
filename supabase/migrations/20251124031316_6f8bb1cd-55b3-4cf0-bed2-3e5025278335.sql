-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create app_role enum
CREATE TYPE public.app_role AS ENUM ('customer', 'agent', 'supervisor', 'admin');

-- Create profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Create user_roles table (separate from profiles for security)
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  UNIQUE(user_id, role)
);

-- Create verification_cases table
CREATE TABLE public.verification_cases (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  agent_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  application_id TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in-progress', 'completed', 'approved', 'rejected', 'escalated')),
  risk_level TEXT CHECK (risk_level IN ('low', 'medium', 'high')),
  decision TEXT CHECK (decision IN ('approve', 'reject', 'escalate')),
  rejection_reason TEXT,
  agent_notes TEXT,
  face_match_score INTEGER CHECK (face_match_score >= 0 AND face_match_score <= 100),
  liveness_score INTEGER CHECK (liveness_score >= 0 AND liveness_score <= 100),
  document_authenticity_score INTEGER CHECK (document_authenticity_score >= 0 AND document_authenticity_score <= 100),
  location_latitude TEXT,
  location_longitude TEXT,
  location_address TEXT,
  location_verified BOOLEAN DEFAULT FALSE,
  scheduled_at TIMESTAMP WITH TIME ZONE,
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Create documents table
CREATE TABLE public.documents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  case_id UUID REFERENCES public.verification_cases(id) ON DELETE CASCADE NOT NULL,
  document_type TEXT NOT NULL CHECK (document_type IN ('national-id', 'passport', 'proof-address', 'selfie', 'other')),
  file_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_size INTEGER,
  mime_type TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'rejected')),
  verification_notes TEXT,
  uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  verified_at TIMESTAMP WITH TIME ZONE
);

-- Create call_recordings table
CREATE TABLE public.call_recordings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  case_id UUID REFERENCES public.verification_cases(id) ON DELETE CASCADE NOT NULL,
  recording_path TEXT NOT NULL,
  duration_seconds INTEGER,
  file_size INTEGER,
  started_at TIMESTAMP WITH TIME ZONE NOT NULL,
  ended_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Create questionnaire_responses table
CREATE TABLE public.questionnaire_responses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  case_id UUID REFERENCES public.verification_cases(id) ON DELETE CASCADE NOT NULL,
  question_id TEXT NOT NULL,
  question_text TEXT NOT NULL,
  question_type TEXT NOT NULL CHECK (question_type IN ('text', 'choice', 'yes-no')),
  answer TEXT,
  answered_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Create verification_checks table
CREATE TABLE public.verification_checks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  case_id UUID REFERENCES public.verification_cases(id) ON DELETE CASCADE NOT NULL,
  check_type TEXT NOT NULL CHECK (check_type IN ('face-match', 'liveness', 'document-auth', 'geo-location', 'watchlist', 'pep', 'duplicate')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed')),
  result TEXT CHECK (result IN ('pass', 'fail', 'clear', 'flagged', 'verified', 'no-match')),
  score INTEGER CHECK (score >= 0 AND score <= 100),
  details JSONB,
  checked_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Enable Row Level Security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verification_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.call_recordings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questionnaire_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verification_checks ENABLE ROW LEVEL SECURITY;

-- Create security definer function for role checking
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- Create function to check if user is agent or admin
CREATE OR REPLACE FUNCTION public.is_agent_or_admin(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id 
    AND role IN ('agent', 'supervisor', 'admin')
  )
$$;

-- RLS Policies for profiles
CREATE POLICY "Users can view their own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Agents can view all profiles"
  ON public.profiles FOR SELECT
  USING (public.is_agent_or_admin(auth.uid()));

-- RLS Policies for user_roles
CREATE POLICY "Users can view their own roles"
  ON public.user_roles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all roles"
  ON public.user_roles FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for verification_cases
CREATE POLICY "Customers can view their own cases"
  ON public.verification_cases FOR SELECT
  USING (auth.uid() = customer_id);

CREATE POLICY "Customers can insert their own cases"
  ON public.verification_cases FOR INSERT
  WITH CHECK (auth.uid() = customer_id);

CREATE POLICY "Agents can view all cases"
  ON public.verification_cases FOR SELECT
  USING (public.is_agent_or_admin(auth.uid()));

CREATE POLICY "Agents can update cases"
  ON public.verification_cases FOR UPDATE
  USING (public.is_agent_or_admin(auth.uid()));

-- RLS Policies for documents
CREATE POLICY "Customers can view their own documents"
  ON public.documents FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.verification_cases
      WHERE verification_cases.id = documents.case_id
      AND verification_cases.customer_id = auth.uid()
    )
  );

CREATE POLICY "Customers can insert their own documents"
  ON public.documents FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.verification_cases
      WHERE verification_cases.id = documents.case_id
      AND verification_cases.customer_id = auth.uid()
    )
  );

CREATE POLICY "Agents can view all documents"
  ON public.documents FOR SELECT
  USING (public.is_agent_or_admin(auth.uid()));

CREATE POLICY "Agents can update documents"
  ON public.documents FOR UPDATE
  USING (public.is_agent_or_admin(auth.uid()));

-- RLS Policies for call_recordings
CREATE POLICY "Customers can view their own recordings"
  ON public.call_recordings FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.verification_cases
      WHERE verification_cases.id = call_recordings.case_id
      AND verification_cases.customer_id = auth.uid()
    )
  );

CREATE POLICY "Agents can view all recordings"
  ON public.call_recordings FOR SELECT
  USING (public.is_agent_or_admin(auth.uid()));

CREATE POLICY "Agents can insert recordings"
  ON public.call_recordings FOR INSERT
  WITH CHECK (public.is_agent_or_admin(auth.uid()));

-- RLS Policies for questionnaire_responses
CREATE POLICY "Customers can view their own responses"
  ON public.questionnaire_responses FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.verification_cases
      WHERE verification_cases.id = questionnaire_responses.case_id
      AND verification_cases.customer_id = auth.uid()
    )
  );

CREATE POLICY "Customers can insert their own responses"
  ON public.questionnaire_responses FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.verification_cases
      WHERE verification_cases.id = questionnaire_responses.case_id
      AND verification_cases.customer_id = auth.uid()
    )
  );

CREATE POLICY "Agents can view all responses"
  ON public.questionnaire_responses FOR SELECT
  USING (public.is_agent_or_admin(auth.uid()));

-- RLS Policies for verification_checks
CREATE POLICY "Customers can view their own checks"
  ON public.verification_checks FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.verification_cases
      WHERE verification_cases.id = verification_checks.case_id
      AND verification_cases.customer_id = auth.uid()
    )
  );

CREATE POLICY "Agents can view all checks"
  ON public.verification_checks FOR SELECT
  USING (public.is_agent_or_admin(auth.uid()));

CREATE POLICY "Agents can insert checks"
  ON public.verification_checks FOR INSERT
  WITH CHECK (public.is_agent_or_admin(auth.uid()));

CREATE POLICY "Agents can update checks"
  ON public.verification_checks FOR UPDATE
  USING (public.is_agent_or_admin(auth.uid()));

-- Create function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Insert profile
  INSERT INTO public.profiles (user_id, full_name, email, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'phone', '')
  );
  
  -- Assign customer role by default
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'customer');
  
  RETURN NEW;
END;
$$;

-- Create trigger for new user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE PLPGSQL
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Create triggers for updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER update_verification_cases_updated_at
  BEFORE UPDATE ON public.verification_cases
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Create indexes for better query performance
CREATE INDEX idx_verification_cases_customer_id ON public.verification_cases(customer_id);
CREATE INDEX idx_verification_cases_agent_id ON public.verification_cases(agent_id);
CREATE INDEX idx_verification_cases_status ON public.verification_cases(status);
CREATE INDEX idx_verification_cases_scheduled_at ON public.verification_cases(scheduled_at);
CREATE INDEX idx_documents_case_id ON public.documents(case_id);
CREATE INDEX idx_call_recordings_case_id ON public.call_recordings(case_id);
CREATE INDEX idx_questionnaire_responses_case_id ON public.questionnaire_responses(case_id);
CREATE INDEX idx_verification_checks_case_id ON public.verification_checks(case_id);
CREATE INDEX idx_user_roles_user_id ON public.user_roles(user_id);