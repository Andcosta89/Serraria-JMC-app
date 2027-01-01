-- Cadastros de terceirizados podem ser usados em serviços e pagamentos sem e-mail.
ALTER TABLE public.usuarios
    ADD COLUMN terceirizado BOOLEAN NOT NULL DEFAULT FALSE,
    ALTER COLUMN email DROP NOT NULL,
    ADD CONSTRAINT usuarios_terceirizado_check CHECK (
        (email IS NOT NULL OR terceirizado)
        AND (NOT terceirizado OR tipo = 'marceneiro')
    );

NOTIFY pgrst, 'reload schema';
