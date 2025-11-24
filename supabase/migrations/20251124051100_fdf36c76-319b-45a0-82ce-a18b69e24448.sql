-- Create agent_schedules table for managing working hours
CREATE TABLE public.agent_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  day_of_week INTEGER NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6), -- 0=Sunday, 6=Saturday
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(agent_id, day_of_week)
);

-- Create agent_settings table for capacity and booking limits
CREATE TABLE public.agent_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  slot_duration INTEGER NOT NULL DEFAULT 30, -- minutes
  max_bookings_per_day INTEGER NOT NULL DEFAULT 12,
  max_bookings_per_slot INTEGER NOT NULL DEFAULT 1,
  break_duration INTEGER NOT NULL DEFAULT 15, -- minutes between calls
  is_accepting_bookings BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.agent_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_settings ENABLE ROW LEVEL SECURITY;

-- RLS Policies for agent_schedules
CREATE POLICY "Admins can manage all schedules"
ON public.agent_schedules
FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'))
WITH CHECK (has_role(auth.uid(), 'admin'));

CREATE POLICY "Agents can view their own schedule"
ON public.agent_schedules
FOR SELECT
TO authenticated
USING (agent_id = auth.uid());

CREATE POLICY "Anyone can view schedules for booking"
ON public.agent_schedules
FOR SELECT
TO authenticated
USING (is_active = true);

-- RLS Policies for agent_settings
CREATE POLICY "Admins can manage all settings"
ON public.agent_settings
FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'))
WITH CHECK (has_role(auth.uid(), 'admin'));

CREATE POLICY "Agents can view their own settings"
ON public.agent_settings
FOR SELECT
TO authenticated
USING (agent_id = auth.uid());

CREATE POLICY "Anyone can view settings for booking"
ON public.agent_settings
FOR SELECT
TO authenticated
USING (is_accepting_bookings = true);

-- Triggers for updated_at
CREATE TRIGGER update_agent_schedules_updated_at
BEFORE UPDATE ON public.agent_schedules
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER update_agent_settings_updated_at
BEFORE UPDATE ON public.agent_settings
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();

-- Create default settings for existing agents
INSERT INTO public.agent_settings (agent_id)
SELECT DISTINCT ur.user_id
FROM public.user_roles ur
WHERE ur.role = 'agent'
ON CONFLICT (agent_id) DO NOTHING;

-- Create default schedule (Mon-Fri 9 AM - 6 PM) for existing agents
INSERT INTO public.agent_schedules (agent_id, day_of_week, start_time, end_time)
SELECT ur.user_id, day_num, '09:00'::TIME, '18:00'::TIME
FROM public.user_roles ur
CROSS JOIN generate_series(1, 5) AS day_num -- Monday to Friday
WHERE ur.role = 'agent'
ON CONFLICT (agent_id, day_of_week) DO NOTHING;