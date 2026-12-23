# Correos de acceso (Supabase Auth)

Se pegan en Supabase → Authentication → Emails → Templates.

- **Confirm signup** → `confirmar.html` · Asunto: `{{ if eq (printf "%v" .Data.idioma) "en" }}Confirm your email to enter the room{{ else }}Confirma tu correo para entrar a la sala{{ end }}`
- **Reset password** → `recuperar.html` · Asunto: `{{ if eq (printf "%v" .Data.idioma) "en" }}Reset your password{{ else }}Restablece tu contraseña{{ end }}`
- **Magic link** → `enlace.html` · Asunto: `{{ if eq (printf "%v" .Data.idioma) "en" }}Your link to enter the room{{ else }}Tu enlace para entrar a la sala{{ end }}`
- **Change email address** → `cambio-correo.html` · Asunto: `{{ if eq (printf "%v" .Data.idioma) "en" }}Confirm your new email{{ else }}Confirma tu correo nuevo{{ end }}`
- **Invite user** → `invitacion.html` · Asunto: `{{ if eq (printf "%v" .Data.idioma) "en" }}You now have access to the room{{ else }}Ya tienes acceso a la sala{{ end }}`
