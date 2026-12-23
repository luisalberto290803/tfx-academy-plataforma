"""Genera las plantillas de correo de Supabase Auth en español e inglés.

Uso: python3 supabase/correos/generar.py
Escribe un .html por correo en esta carpeta. Cada uno se pega en
Supabase → Authentication → Emails → Templates, con el asunto de ASUNTOS.
Las variables {{ .X }} las llena Supabase al mandar el correo.
Cada texto lleva los dos idiomas; Supabase elige con user_metadata.idioma (español si falta).
"""

from pathlib import Path

AQUI = Path(__file__).parent
CONFIRMAR = "{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}"


def b(es: str, en: str) -> str:
    """Los dos idiomas en la misma plantilla. printf evita el error cuando la cuenta no tiene idioma."""
    return '{{ if eq (printf "%v" .Data.idioma) "en" }}' + en + "{{ else }}" + es + "{{ end }}"


PIE = b(
    "Recibes este correo porque se usó esta dirección en TFX Academy. "
    "Es un aviso de tu cuenta y no se puede desactivar.",
    "You're receiving this email because this address was used at TFX Academy. "
    "It's a notice about your account and can't be turned off.",
)

CORREOS = {
    "confirmar": {
        "plantilla": "Confirm signup",
        "asunto": b("Confirma tu correo para entrar a la sala", "Confirm your email to enter the room"),
        "pre": b("Un clic y ya estás dentro.", "One click and you're in."),
        "titulo": b("Hola{{ if .Data.nombre }}, {{ .Data.nombre }}{{ end }}. Confirma tu correo", "Hi{{ if .Data.nombre }}, {{ .Data.nombre }}{{ end }}. Confirm your email"),
        "parrafos": [b("Ya casi estás dentro. Confirma que este correo es tuyo y entras directo a la sala.", "You're almost in. Confirm that this email is yours and you'll go straight to the room.")],
        "cta": b("Confirmar y entrar", "Confirm and sign in"),
        "enlace": CONFIRMAR + "&type=email&next=/inicio",
        "nota": b("Tu usuario es {{ .Email }}. Si no creaste esta cuenta, ignora este correo.", "Your username is {{ .Email }}. If you didn't create this account, ignore this email."),
    },
    "recuperar": {
        "plantilla": "Reset password",
        "asunto": b("Restablece tu contraseña", "Reset your password"),
        "pre": b("El enlace vence en 1 hora.", "The link expires in 1 hour."),
        "titulo": b("Crea una contraseña nueva", "Create a new password"),
        "parrafos": [
            b(
                "Alguien pidió restablecer la contraseña de tu cuenta {{ .Email }}. "
                "Usa el botón para crear una nueva. El enlace vence en 1 hora y solo funciona una vez.",
                "Someone asked to reset the password for your account {{ .Email }}. Use the button to create a new one. The link expires in 1 hour and only works once.",
            )
        ],
        "cta": b("Crear contraseña nueva", "Create new password"),
        "enlace": CONFIRMAR + "&type=recovery",
        "nota": b("Si no fuiste tú, ignora este correo. Tu contraseña actual sigue funcionando.", "If this wasn't you, ignore this email. Your current password still works."),
    },
    "enlace": {
        "plantilla": "Magic link",
        "asunto": b("Tu enlace para entrar a la sala", "Your link to enter the room"),
        "pre": b("Entra sin contraseña. Vence en 1 hora.", "Sign in without a password. Expires in 1 hour."),
        "titulo": b("Entra a la sala", "Enter the room"),
        "parrafos": [b("Pediste entrar sin contraseña. Usa el botón y entras directo. El enlace vence en 1 hora y solo funciona una vez.", "You asked to sign in without a password. Use the button to go straight in. The link expires in 1 hour and only works once.")],
        "cta": b("Entrar a la sala", "Enter the room"),
        "enlace": CONFIRMAR + "&type=email&next=/inicio",
        "nota": b("Si no lo pediste tú, ignora este correo. Nadie puede entrar sin abrir este enlace.", "If you didn't ask for this, ignore this email. Nobody can sign in without opening this link."),
    },
    "cambio-correo": {
        "plantilla": "Change email address",
        "asunto": b("Confirma tu correo nuevo", "Confirm your new email"),
        "pre": b("Falta un paso para cambiar tu correo.", "One more step to change your email."),
        "titulo": b("Confirma tu correo nuevo", "Confirm your new email"),
        "parrafos": [
            b(
                "Pediste cambiar el correo de tu cuenta de {{ .Email }} a {{ .NewEmail }}. "
                "Confirma con el botón y desde ahí entras con el correo nuevo.",
                "You asked to change your account's email from {{ .Email }} to {{ .NewEmail }}. Confirm with the button, and from then on you'll sign in with the new email.",
            )
        ],
        "cta": b("Confirmar correo nuevo", "Confirm new email"),
        "enlace": CONFIRMAR + "&type=email_change&next=/inicio",
        "nota": b("Si no pediste este cambio, ignora este correo y tu cuenta se queda igual.", "If you didn't ask for this change, ignore this email and your account stays the same."),
    },
    "invitacion": {
        "plantilla": "Invite user",
        "asunto": b("Ya tienes acceso a la sala", "You now have access to the room"),
        "pre": b("Crea tu contraseña y entra.", "Create your password and sign in."),
        "titulo": b("Ya tienes acceso a la sala", "You now have access to the room"),
        "parrafos": [b("Te dimos acceso a TFX Academy con el correo {{ .Email }}. Crea tu contraseña y entra a la sala.", "We've given you access to TFX Academy with the email {{ .Email }}. Create your password and enter the room.")],
        "cta": b("Crear mi contraseña", "Create my password"),
        "enlace": CONFIRMAR + "&type=invite&next=/acceso/nueva",
        "nota": b("Si el enlace ya no funciona, entra a la plataforma y elige Olvidé mi contraseña.", "If the link no longer works, go to the platform and choose Forgot my password."),
    },
}

FUENTE = "'Schibsted Grotesk', Arial, Helvetica, sans-serif"


def html(c: dict) -> str:
    parrafos = "".join(
        f'<p style="margin:0 0 16px;color:#4A4538;font-size:16px;line-height:1.6">{p}</p>' for p in c["parrafos"]
    )
    return f"""<!DOCTYPE html>
<html lang="{b("es", "en")}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>{c["asunto"]}</title>
</head>
<body style="margin:0;padding:0;background:#EFEDE6">
<span style="display:none;max-height:0;overflow:hidden;opacity:0">{c["pre"]}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#EFEDE6">
<tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background:#FFFFFF;border-radius:10px;overflow:hidden;font-family:{FUENTE};color:#0F0D05">
<tr><td style="background:#000000;padding:20px 28px">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td style="padding-right:10px;vertical-align:middle"><img src="{{{{ .SiteURL }}}}/correo/rayo.png" width="20" height="23" alt="" style="display:block;border:0"></td>
<td style="vertical-align:middle;color:#FFFFFF;font-weight:700;font-size:16px;font-family:{FUENTE}">TFX Academy</td>
</tr></table>
</td></tr>
<tr><td style="padding:32px 28px 28px">
<h1 style="margin:0 0 16px;font-size:26px;line-height:1.2;color:#0F0D05;font-family:{FUENTE}">{c["titulo"]}</h1>
{parrafos}
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 20px"><tr>
<td style="background:#FFD248;border-radius:999px">
<a href="{c["enlace"]}" style="display:inline-block;padding:14px 24px;color:#000000;font-weight:700;font-size:16px;text-decoration:none;font-family:{FUENTE}">{c["cta"]}</a>
</td></tr></table>
<p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#5C5647">{c["nota"]}</p>
<p style="margin:0;font-size:13px;line-height:1.6;color:#6E6857">{b("Si el botón no abre, copia este enlace en tu navegador:", "If the button doesn't open, copy this link into your browser:")}<br><a href="{c["enlace"]}" style="color:#5C4A00;word-break:break-all">{c["enlace"]}</a></p>
</td></tr>
<tr><td style="background:#F7F6F2;padding:18px 28px;font-size:12px;line-height:1.6;color:#6E6857;font-family:{FUENTE}">{PIE}<br>TFX Academy</td></tr>
</table>
</td></tr>
</table>
</body>
</html>
"""


if __name__ == "__main__":
    lineas = ["# Correos de acceso (Supabase Auth)", "", "Se pegan en Supabase → Authentication → Emails → Templates.", ""]
    for nombre, c in CORREOS.items():
        (AQUI / f"{nombre}.html").write_text(html(c), encoding="utf-8")
        lineas.append(f"- **{c['plantilla']}** → `{nombre}.html` · Asunto: `{c['asunto']}`")
    (AQUI / "README.md").write_text("\n".join(lineas) + "\n", encoding="utf-8")
    print("listo")
