-- Permite retirar um marceneiro da equipe sem remover o vínculo com o histórico.
ALTER TABLE public.usuarios ADD COLUMN IF NOT EXISTS ativo BOOLEAN NOT NULL DEFAULT TRUE;
NOTIFY pgrst, 'reload schema';
