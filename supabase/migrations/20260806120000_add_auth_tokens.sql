-- Add auth_tokens table for activation and password reset tokens
CREATE TABLE IF NOT EXISTS public.auth_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT ALL ON public.auth_tokens TO service_role;
GRANT SELECT ON public.auth_tokens TO authenticated;

CREATE INDEX IF NOT EXISTS auth_tokens_token_idx ON public.auth_tokens (token);
